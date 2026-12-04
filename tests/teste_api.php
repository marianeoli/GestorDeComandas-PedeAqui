<?php
declare(strict_types=1);

// Execute em uma instalação de teste. O fluxo grava uma comanda paga.
$base = rtrim($argv[1] ?? 'http://localhost/PedeAqui', '/');
$admin = ['email'=>$argv[2] ?? 'admin@cantinadarose.com','password'=>$argv[3] ?? 'Rose@2026Admin'];
$staff = ['email'=>$argv[4] ?? 'atendente@cantinadarose.com','password'=>$argv[5] ?? 'Rose@2026Equipe'];

function verify(bool $condition,string $label): void {
    if (!$condition) throw new RuntimeException($label);
}
function client(string $base): Closure {
    $cookie = '';
    return function (string $route,string $method='GET',?array $data=null,int $expected=200,array $params=[]) use ($base,&$cookie): array {
        $headers = ['Accept: application/json','Content-Type: application/json'];
        if ($cookie) $headers[] = 'Cookie: '.$cookie;
        $context = stream_context_create(['http'=>[
            'method'=>$method,'header'=>implode("\r\n",$headers),'content'=>$data===null ? '' : json_encode($data),
            'ignore_errors'=>true,'timeout'=>10,
        ]]);
        $raw = @file_get_contents($base.'/api/gateway.php?'.http_build_query(['route'=>$route]+$params), false, $context);
        if ($raw===false) throw new RuntimeException('Sem resposta do servidor.');
        preg_match('~^HTTP/\S+ (\d+)~',$http_response_header[0],$status);
        verify((int)$status[1]===$expected,"$method $route: esperado $expected, recebido $status[1]. $raw");
        foreach ($http_response_header as $header) {
            if (preg_match('/^Set-Cookie:\s*([^;]+)/i',$header,$match)) $cookie=$match[1];
        }
        return json_decode($raw,true,512,JSON_THROW_ON_ERROR);
    };
}

try {
    $public = client($base);
    $manager = client($base);
    $waiter = client($base);
    $public('/orders','GET',null,401);
    verify($manager('/login','POST',$admin)['role']==='admin','Login administrativo');
    verify($waiter('/login','POST',$staff)['role']==='staff','Login da equipe');
    $waiter('/admin/catalog','GET',null,403);
    $menu=$public('/menu');
    verify(count($menu['products'])>0,'Cardápio vazio');
    $product=$menu['products'][0];
    $table=(string) random_int(100000,999999);
    $initial=$waiter('/orders','POST',['customer'=>'Teste','table'=>$table,'people'=>2]);
    $order='/orders/'.$initial['id'];

    $token=bin2hex(random_bytes(24));
    $line=['product_id'=>$product['id'],'qty'=>1,'note'=>'Teste automatizado'];
    $first=['table'=>$table,'token'=>$token,'items'=>[$line]];
    $public('/customer/orders','POST',$first);
    $public('/customer/orders','POST',$first);
    $detail=$waiter($order);
    verify(count($detail['items'])===1,'Envio duplicado');
    $batches=$waiter('/kitchen')['batches'];
    $matches=array_values(array_filter($batches,fn($batch)=>$batch['order_id']===$initial['id']));
    verify(count($matches)===1,'Primeiro lote na cozinha');
    $stage='/kitchen/'.$matches[0]['id'];
    $public('/customer/orders/'.$token.'/delivery','POST',['confirm'=>true],409);
    $waiter($stage,'PATCH',['status'=>'prep']);
    verify($public('/customer/orders/'.$token)['status']==='prep','Status em preparo');
    $second=bin2hex(random_bytes(24));
    $public('/customer/orders','POST',array_replace($first,['token'=>$second]));
    $new=$waiter($order);
    verify(count($new['items'])===2,'Segundo pedido na mesma comanda');

    $waiter($stage,'PATCH',['status'=>'done']);
    verify($public('/customer/orders/'.$token)['status']==='done','Status pronto');
    $public('/customer/orders/'.$token.'/delivery','POST',['confirm'=>true]);
    $waiter($stage.'/delivery','POST',['confirm'=>true]);
    verify($public('/customer/orders/'.$token)['delivered_by']==='customer','A primeira confirmação permanece');
    $secondStage='/kitchen/'.$new['items'][1]['batch_id'];
    $waiter($secondStage,'PATCH',['status'=>'prep']);
    $waiter($secondStage,'PATCH',['status'=>'done']);
    $waiter($secondStage.'/delivery','POST',['confirm'=>true]);
    verify($public('/customer/orders/'.$second)['delivered_by']==='staff','Entrega da equipe sincronizada no cliente');
    $total=$product['price']*2;
    $payments=[['method'=>$menu['settings']['methods'][0],'amount'=>$total]];
    $waiter($order.'/pay','POST',['expected_total'=>$total,'payments'=>$payments]);
    verify($manager($order)['status']==='PAGA','Comanda paga no histórico');
    $waiter($order.'/pay','POST',['payments'=>$payments],409);
    $waiter($order,'GET',null,403);
    $manager('/logout','POST',['logout'=>true]);
    $manager('/me','GET',null,401);
    echo "Login, permissões, cozinha, pedidos contínuos, entrega, pagamento e histórico verificados.\n";
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage().PHP_EOL);
    exit(1);
}
