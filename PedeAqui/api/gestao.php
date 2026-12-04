<?php
declare(strict_types=1);

function catalog(PDO $db): array {
    return ['categories'=>rows($db,'SELECT * FROM categories ORDER BY position,id'),'products'=>products($db,false)];
}
function catalogWrite(PDO $db,string $type,string $method,?int $id): array {
    if (!in_array($type,['categories','products'],true)) stop(404,'Cadastro não encontrado.');
    if ($id!==null && !one($db,"SELECT id FROM $type WHERE id=?",$id)) stop(404,'Cadastro não encontrado.');
    if ($method==='DELETE') {
        if ($type==='categories') stmt($db,'DELETE FROM products WHERE category=?',$id);
        stmt($db,"DELETE FROM $type WHERE id=?",$id);
        return ['ok'=>true];
    }
    $data=body();
    $fields=['name','position','active'];
    $values=[stringVal($data['name'] ?? null,'nome'),integer($data['position'] ?? null,'ordem'),(int)(($data['active'] ?? false)===true)];
    if ($type==='products') {
        $category=integer($data['category'] ?? null,'categoria',1);
        if (!one($db,'SELECT id FROM categories WHERE id=?',$category)) stop(400,'Selecione uma categoria existente.');
        $fields=array_merge($fields,['category','description','price','image','extras']);
        $values=array_merge($values,[$category,stringVal($data['description'] ?? '','descrição',true,1000),
            integer($data['price'] ?? null,'preço'),imageUrl($data['image'] ?? ''),jsonData(strings($data['extras'] ?? [],'adicionais'))]);
    }
    if ($id===null) {
        $cols=implode(',',$fields);
        $markers=implode(',',array_fill(0,count($fields),'?'));
        stmt($db,"INSERT INTO $type($cols) VALUES ($markers)",...$values);
    } else {
        $changes=implode('=?,',$fields).'=?';
        $values[]=$id;
        stmt($db,"UPDATE $type SET $changes WHERE id=?",...$values);
    }
    return ['ok'=>true];
}
function saveSettings(PDO $db): array {
    $data=body();
    $methods=strings($data['methods'] ?? [],'pagamentos');
    if (!$methods || array_diff($methods,METHODS)) stop(400,'Selecione as formas de pagamento aceitas.');
    $current=settings($db);
    $delivery=$current['delivery_config'];
    if (array_key_exists('delivery_config',$data)) {
        $config=$data['delivery_config'];
        if (!is_array($config)) stop(400,'Confira as configurações de delivery.');
        $number=stringVal($config['whatsapp'] ?? '','WhatsApp da empresa',true,40);
        $delivery=[
            'whatsapp'=>$number === '' ? '' : brazilPhone($number,'WhatsApp da empresa'),
            'fee'=>integer($config['fee'] ?? 0,'taxa de entrega',0,10000000),
            'minimum'=>integer($config['minimum'] ?? 0,'valor mínimo',0,10000000),
            'open'=>($config['open'] ?? false)===true,
            'hours'=>stringVal($config['hours'] ?? '','horário',true,150),
        ];
        if ($delivery['open'] && !$delivery['whatsapp']) stop(400,'Informe o WhatsApp da empresa para abrir o delivery.');
    }
    stmt($db,'UPDATE settings SET name=?,logo=?,service=?,methods=?,prep_minutes=?,delivery_config=? WHERE id=1',
        stringVal($data['name'] ?? null,'estabelecimento'),imageUrl($data['logo'] ?? ''),
        integer($data['service'] ?? null,'taxa de serviço',0,10000),jsonData($methods),
        integer($data['prep_minutes'] ?? $current['prep_minutes'],'tempo de preparo',1,180),jsonData($delivery));
    return settings($db);
}
function users(PDO $db): array {
    return rows($db,'SELECT id,name,email,role,active FROM users ORDER BY id');
}
function saveUser(PDO $db,?int $id): array {
    $data=body();
    $role=$data['role'] ?? '';
    if (!in_array($role,VALID_ROLES,true)) stop(400,'Selecione a função.');
    $active=(int)(($data['active'] ?? false)===true);
    if ($id===(int)$_SESSION['uid'] && (!$active || $role!=='admin')) stop(400,'Mantenha sua conta de administração ativa.');
    $name=stringVal($data['name'] ?? null,'nome');
    $email=strtolower(stringVal($data['email'] ?? null,'e-mail'));
    if (!filter_var($email,FILTER_VALIDATE_EMAIL)) stop(400,'Informe um e-mail válido.');
    $password=stringVal($data['password'] ?? '','senha',$id!==null,72);
    if ($password!=='' && (strlen($password)<8 || strlen($password)>72)) stop(400,'Use de 8 a 72 bytes na senha.');
    if ($id===null) {
        stmt($db,'INSERT INTO users(name,email,password,role,active) VALUES (?,?,?,?,?)',$name,$email,password_hash($password,PASSWORD_DEFAULT),$role,$active);
    } else {
        if (!one($db,'SELECT id FROM users WHERE id=?',$id)) stop(404,'Usuário não encontrado.');
        stmt($db,'UPDATE users SET name=?,email=?,role=?,active=? WHERE id=?',$name,$email,$role,$active,$id);
        if ($password!=='') stmt($db,'UPDATE users SET password=? WHERE id=?',password_hash($password,PASSWORD_DEFAULT),$id);
    }
    return ['ok'=>true];
}
function dashboard(PDO $db): array {
    $period=[$_GET['start'] ?? '',$_GET['end'] ?? ''];
    foreach ($period as $date) {
        if (!is_string($date) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D',$date,$parts)
            || !checkdate((int)$parts[2],(int)$parts[3],(int)$parts[1])) stop(400,'Informe um período válido.');
    }
    if ($period[0]>$period[1]) stop(400,'Informe um período válido.');
    $condition="o.status='PAGA' AND LEFT(o.ended,10) BETWEEN ? AND ?";
    $totals=one($db,"SELECT COUNT(*) AS count, COALESCE(SUM(o.total),0) AS revenue FROM orders o WHERE $condition",...$period);
    return ['count'=>(int)$totals['count'],'revenue'=>(int)$totals['revenue'],
        'methods'=>rows($db,"SELECT p.method,SUM(p.amount) AS total FROM payments p JOIN orders o ON o.id=p.order_id WHERE $condition GROUP BY p.method",...$period),
        'sales'=>rows($db,"SELECT LEFT(o.ended,10) AS day,SUM(o.total) AS total FROM orders o WHERE $condition GROUP BY day ORDER BY day",...$period),
        'ranking'=>rows($db,"SELECT i.name,SUM(i.qty) AS qty FROM items i JOIN batches b ON b.id=i.batch_id JOIN orders o
            ON o.id=b.order_id WHERE i.cancelled=0 AND $condition GROUP BY i.name ORDER BY qty DESC,i.name LIMIT 10",...$period)];
}
function cashList(PDO $db): array {
    return rows($db,"SELECT c.*, c.opening+COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.cash_id=c.id AND p.method='Dinheiro'),0)
        AS balance FROM cash c ORDER BY c.id DESC");
}
function cashChange(PDO $db): array {
    $data=body();
    $value=integer($data['value'] ?? null,'valor');
    $current=one($db,'SELECT * FROM cash WHERE ended IS NULL');
    $action=$data['action'] ?? '';
    if ($action==='open' && !$current) {
        stmt($db,'INSERT INTO cash(opened,opening,opened_by) VALUES (?,?,?)',nowIso(),$value,$_SESSION['uid']);
    } elseif ($action==='close' && $current) {
        $sales=one($db,"SELECT COALESCE(SUM(amount),0) AS total FROM payments WHERE cash_id=? AND method='Dinheiro'",$current['id']);
        stmt($db,'UPDATE cash SET ended=?,counted=?,expected=?,closed_by=? WHERE id=?',nowIso(),$value,
            $current['opening']+(int)$sales['total'],$_SESSION['uid'],$current['id']);
    } else stop(409,'O estado do caixa já mudou.');
    return ['ok'=>true];
}

function changeHistory(PDO $db): array {
    $data=body();
    $action=$data['action'] ?? '';
    if ($action==='restore') {
        $result=stmt($db,"UPDATE orders SET history_archived_at=NULL
            WHERE status IN ('PAGA','CANCELADA') AND history_archived_at IS NOT NULL");
        return ['count'=>$result->rowCount()];
    }
    if (!in_array($action,['archive','delete'],true)) stop(400,'Selecione a ação para o histórico.');

    $selection=$data['ids'] ?? [];
    if (!is_array($selection) || !$selection || count($selection)>10000) stop(400,'Selecione as comandas.');
    $ids=array_values(array_unique(array_map(fn($id)=>integer($id,'comanda',1,2147483647),$selection)));
    $slots=implode(',',array_fill(0,count($ids),'?'));
    if ($action==='archive') {
        $result=stmt($db,"UPDATE orders SET history_archived_at=? WHERE status IN ('PAGA','CANCELADA')
            AND history_archived_at IS NULL AND id IN ($slots)",nowIso(),...$ids);
        return ['count'=>$result->rowCount()];
    }

    $closed=rows($db,"SELECT id FROM orders WHERE status IN ('PAGA','CANCELADA') AND id IN ($slots) FOR UPDATE",...$ids);
    if (!$closed) return ['count'=>0];
    $ids=array_column($closed,'id');
    $slots=implode(',',array_fill(0,count($ids),'?'));
    stmt($db,"DELETE i FROM items i JOIN batches b ON b.id=i.batch_id WHERE b.order_id IN ($slots)",...$ids);
    stmt($db,"DELETE FROM batches WHERE order_id IN ($slots)",...$ids);
    stmt($db,"DELETE FROM payments WHERE order_id IN ($slots)",...$ids);
    $result=stmt($db,"DELETE FROM orders WHERE id IN ($slots)",...$ids);
    return ['count'=>$result->rowCount()];
}
