<?php
declare(strict_types=1);

require_once __DIR__.'/lib.php';
require_once __DIR__.'/comandas.php';
require_once __DIR__.'/gestao.php';
require_once __DIR__.'/delivery.php';

function handleRoute(PDO $db,string $path,string $method): array {
    if ($path==='/menu' && $method==='GET') {
        $result=menu($db);
        if (isset($_GET['table'])) $result['table_name']=tableName($db,$_GET['table'],true);
        return $result;
    }
    if ($path==='/delivery/orders' && $method==='POST') return submitDelivery($db);
    if ($path==='/login' && $method==='POST') {
        $data=body();
        $email=strtolower(stringVal($data['email'] ?? null,'e-mail'));
        $password=stringVal($data['password'] ?? null,'senha');
        $user=one($db,'SELECT id,password FROM users WHERE email=? AND active=1',$email);
        if (!$user || !password_verify($password,$user['password'])) stop(401,'E-mail ou senha inválidos.');
        $_SESSION['uid']=$user['id'];
        return account($db);
    }
    if ($path==='/logout' && $method==='POST') {
        unset($_SESSION['uid']);
        return ['ok'=>true];
    }
    if ($path==='/customer/profile' && $method==='POST') return saveCustomerName($db);
    if ($path==='/customer/draft' && in_array($method,['GET','PUT'],true)) return draft($db,$method);
    if ($path==='/customer/orders' && $method==='POST') return submitOrder($db);
    if ($method==='GET' && preg_match('~^/customer/orders/([A-Za-z0-9_-]{32,200})$~D',$path,$match)) {
        return customerStatus($db,$match[1]);
    }
    if ($method==='GET' && preg_match('~^/customer/orders/([A-Za-z0-9_-]{32,200})/account$~D',$path,$match)) {
        return customerAccount($db,$match[1]);
    }
    if ($method==='POST' && preg_match('~^/customer/orders/([A-Za-z0-9_-]{32,200})/new-account$~D',$path,$match)) {
        body();
        return startNewCustomerOrder($db,$match[1]);
    }
    if ($method==='POST' && preg_match('~^/customer/orders/([A-Za-z0-9_-]{32,200})/delivery$~D',$path,$match)) {
        body();
        return confirmDelivery($db,customerStatus($db,$match[1]),'customer');
    }
    if (strpos($path,'/admin/')===0) {
        account($db,'admin');
        if ($path==='/admin/catalog' && $method==='GET') return catalog($db);
        if (preg_match('~^/admin/catalog/(categories|products)(?:/(\d+))?$~D',$path,$match)) {
            $id=isset($match[2]) ? (int)$match[2] : null;
            if (($id===null && $method==='POST') || ($id!==null && in_array($method,['PUT','DELETE'],true))) {
                return catalogWrite($db,$match[1],$method,$id);
            }
        }
        if ($path==='/admin/history' && $method==='POST') return changeHistory($db);
        if ($path==='/admin/dashboard' && $method==='GET') return dashboard($db);
        if ($path==='/admin/settings' && $method==='PUT') return saveSettings($db);
        if ($path==='/admin/cash' && $method==='GET') return cashList($db);
        if ($path==='/admin/cash' && $method==='POST') return cashChange($db);
        if ($path==='/admin/users' && $method==='GET') return users($db);
        if ($path==='/admin/users' && $method==='POST') return saveUser($db,null);
        if ($method==='PUT' && preg_match('~^/admin/users/(\d+)$~D',$path,$match)) return saveUser($db,(int)$match[1]);
        stop(404,'Rota não encontrada.');
    }
    $user=account($db);
    if ($path==='/me' && $method==='GET') return $user;
    if ($path==='/tables' && $method==='GET') {
        return ['mesas'=>rows($db,'SELECT numero FROM mesas ORDER BY numero')];
    }
    if ($path==='/tables' && $method==='POST') {
        $number=integer(body()['number'] ?? null,'número da mesa',1,65535);
        if (!one($db,'SELECT numero FROM mesas WHERE numero=?',$number)) {
            stmt($db,'INSERT INTO mesas(numero,qr_token) VALUES (?,?)',$number,bin2hex(random_bytes(16)));
        }
        return ['number'=>$number];
    }
    if ($path==='/legacy/tables' && $method==='GET') return ['mesas'=>rows($db,'SELECT numero,qr_token FROM mesas ORDER BY numero')];
    if ($path==='/orders' && $method==='GET') {
        $history=($_GET['history'] ?? '')==='1';
        if ($history && $user['role']!=='admin') stop(403,'Acesso reservado à administração.');
        return orderList($db,$history,($_GET['archived'] ?? '')==='1');
    }
    if ($path==='/orders' && $method==='POST') {
        $data=body();
        return ['id'=>openOrder($db,stringVal($data['customer'] ?? null,'cliente'),tableName($db,$data['table'] ?? ''),
            strtoupper(stringVal($data['code'] ?? '','código',true,40)),integer($data['people'] ?? null,'pessoas',1,999),
            stringVal($data['note'] ?? '','observação',true,500))];
    }
    if (preg_match('~^/orders/(\d+)(?:/(pay|items)(?:/(\d+))?)?$~D',$path,$match)) {
        $id=(int)$match[1];
        if (!isset($match[2]) && $method==='GET') return orderDetail($db,$id,$user);
        if (!isset($match[2]) && $method==='PATCH') return changeOrder($db,$id);
        if (($match[2] ?? '')==='pay' && !isset($match[3]) && $method==='POST') return pay($db,$id);
        if (($match[2] ?? '')==='items' && !isset($match[3]) && $method==='POST') {
            getOrder($db,$id,true);
            addBatch($db,$id,body()['items'] ?? []);
            return ['ok'=>true];
        }
        if (($match[2] ?? '')==='items' && isset($match[3]) && $method==='PATCH') return editLine($db,$id,(int)$match[3]);
    }
    if ($path==='/kitchen' && $method==='GET') return kitchen($db);
    if ($method==='PATCH' && preg_match('~^/kitchen/(\d+)$~D',$path,$match)) return kitchenAdvance($db,(int)$match[1]);
    if ($method==='POST' && preg_match('~^/kitchen/(\d+)/delivery$~D',$path,$match)) {
        body();
        return staffDelivery($db,(int)$match[1]);
    }
    stop(404,'Rota não encontrada.');
}

$method=$_SERVER['REQUEST_METHOD'] ?? 'GET';
$path=$routeOverride ?? $_GET['route'] ?? '/';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
try {
    session_name('PEDEAQUI');
    session_start([
        'cookie_httponly' => true,
        'cookie_secure'   => false,
        'cookie_samesite' => 'Lax',
        'cookie_path'     => '/',
    ]);
    if (!is_string($path) || !in_array($method,['GET','POST','PATCH','PUT','DELETE'],true)) stop(404,'Rota não encontrada.');
    if ($path==='/logout' && $method==='POST') body();
    $db=connect();
    $write=!in_array($path,['/login','/logout'],true) && $method!=='GET';
    $result=withTransaction($db,$write,fn()=>handleRoute($db,$path,$method));
    echo jsonData($result);
} catch (HttpFailure $error) {
    http_response_code($error->getCode());
    echo jsonData(['error'=>$error->getMessage()]);
} catch (PDOException $error) {
    $conflict=$error->getCode()==='23000';
    if (!$conflict) error_log($error->getMessage());
    http_response_code($conflict ? 409 : 503);
    echo jsonData(['error'=>$conflict ? 'Registro duplicado ou ainda vinculado.' : 'Banco indisponível. Confira a configuração e a importação dos scripts.']);
} catch (Throwable $error) {
    error_log($error->getMessage());
    http_response_code(500);
    echo jsonData(['error'=>'O sistema não conseguiu concluir a operação.']);
}

