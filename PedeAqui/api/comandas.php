<?php
declare(strict_types=1);

function openOrder(PDO $db,string $customer,string $table,string $code='',int $people=1,string $note=''): int {
    return insert($db,'INSERT INTO orders(code,customer,table_name,people,note,opened) VALUES (?,?,?,?,?,?)',
        $code ?: strtoupper(bin2hex(random_bytes(5))),$customer,$table,$people,$note,nowIso());
}
function getOrder(PDO $db,int $id,bool $open=false): array {
    $order=one($db,'SELECT * FROM orders WHERE id=?',$id);
    if (!$order) stop(404,'Comanda não encontrada.');
    if ($open && $order['status']!=='ABERTA') stop(409,'A comanda já foi encerrada.');
    $order['delivery']=json_decode($order['delivery'] ?? 'null',true,512,JSON_THROW_ON_ERROR);
    unset($order['delivery_key']);
    return $order;
}
function orderItems(PDO $db,int $id,bool $batch=false): array {
    $filter=$batch ? 'b.id' : 'b.order_id';
    $name=$batch ? '' : ',b.customer_name';
    return decodedRows(rows($db,"SELECT i.*,b.status AS stage,b.created,b.delivered_at,b.delivered_by$name FROM items i JOIN batches b ON b.id=i.batch_id WHERE $filter=? ORDER BY i.id",$id),'extras');
}
function subtotal(array $items): int {
    return array_sum(array_map(fn($i) => $i['cancelled'] ? 0 : $i['price']*$i['qty'],$items));
}
function addBatch(PDO $db,int $order,mixed $entries,?string $token=null,?string $customerName=null): void {
    if (!is_array($entries) || count($entries)<1 || count($entries)>100) stop(400,'Selecione pelo menos um item.');
    $id=insert($db,'INSERT INTO batches(order_id,token,created,customer_name) VALUES (?,?,?,?)',$order,$token ?? bin2hex(random_bytes(24)),nowIso(),$customerName);
    foreach ($entries as $entry) {
        if (!is_array($entry)) stop(400,'Item inválido.');
        $product=one($db,'SELECT p.* FROM products p JOIN categories c ON c.id=p.category WHERE p.id=? AND p.active=1 AND c.active=1',
            integer($entry['product_id'] ?? null,'produto',1));
        if (!$product) stop(409,'Um dos produtos ficou indisponível.');
        $extras=strings($entry['extras'] ?? [],'adicionais');
        if (array_diff($extras,json_decode($product['extras'],true,512,JSON_THROW_ON_ERROR))) stop(400,'Adicional indisponível.');
        stmt($db,'INSERT INTO items(batch_id,product_id,name,price,image,qty,extras,note) VALUES (?,?,?,?,?,?,?,?)',
            $id,$product['id'],$product['name'],$product['price'],$product['image'],
            integer($entry['qty'] ?? null,'quantidade',1,99),jsonData($extras),stringVal($entry['note'] ?? '','observação',true,500));
    }
}
function draft(PDO $db,string $method): array {
    $table=tableName($db,$_GET['table'] ?? '',true);
    $token=$_SESSION['draft_token'] ??= bin2hex(random_bytes(32));
    if ($method==='PUT') {
        $entries=body()['items'] ?? null;
        if (!is_array($entries) || count($entries)>100) stop(400,'Confira os itens do carrinho.');
        foreach ($entries as $entry) {
            if (!is_array($entry) || !is_array($entry['item'] ?? null) || !is_string($entry['item']['id'] ?? null)
                || !is_int($entry['quantidade'] ?? null) || !is_array($entry['extras'] ?? null)) stop(400,'Item inválido.');
        }
        $encoded=jsonData($entries);
        stmt($db,'INSERT INTO drafts(token,table_name,entries) VALUES (?,?,?) ON DUPLICATE KEY UPDATE entries=?',
            $token,$table,$encoded,$encoded);
        return ['ok'=>true];
    }
    $saved=one($db,'SELECT entries FROM drafts WHERE token=? AND table_name=?',$token,$table);
    $lastOrder=$_SESSION['customer_orders'][$table] ?? null;
    if ($lastOrder && !one($db,'SELECT id FROM batches WHERE token=?',$lastOrder)) {
        unset($_SESSION['customer_orders'][$table]);
        $lastOrder=null;
    }
    return ['items'=>$saved ? json_decode($saved['entries'],true,512,JSON_THROW_ON_ERROR) : [],
        'last_order'=>$lastOrder,'customer_name'=>$_SESSION['customer_names'][$table] ?? null];
}
function saveCustomerName(PDO $db): array {
    $data=body();
    $table=tableName($db,$data['table'] ?? '',true);
    if ($table==='Balcão/Retirada') stop(400,'Use o QR Code de uma mesa.');
    $name=stringVal($data['name'] ?? null,'nome',false,60);
    $_SESSION['customer_names'][$table]=$name;
    return ['name'=>$name];
}
function submitOrder(PDO $db): array {
    $data=body();
    $table=tableName($db,$data['table'] ?? '',true);
    if ($table==='Balcão/Retirada') stop(400,'Use o QR Code de uma mesa.');
    $token=stringVal($data['token'] ?? null,'pedido');
    if (!preg_match('/^[0-9A-Za-z_-]{32,200}$/D',$token)) stop(400,'Identificador do pedido inválido.');
    if (!one($db,'SELECT id FROM batches WHERE token=?',$token)) {
        $open=rows($db,"SELECT id FROM orders WHERE table_name=? AND status='ABERTA' AND delivery IS NULL ORDER BY id LIMIT 2",$table);
        if (count($open)>1) stop(409,'Há mais de uma comanda nessa mesa. Peça ajuda à equipe.');
        $name=$_SESSION['customer_names'][$table] ?? null;
        $id=$open[0]['id'] ?? openOrder($db,$name ?? 'Cliente da mesa',$table);
        addBatch($db,$id,$data['items'] ?? [],$token,$name);
        stmt($db,'DELETE FROM drafts WHERE token=? AND table_name=?',$_SESSION['draft_token'] ?? '',$table);
    }
    $_SESSION['customer_orders'][$table]=$token;
    return ['token'=>$token];
}
function customerStatus(PDO $db,string $token): array {
    $batch=one($db,'SELECT b.id,b.status,b.created,b.delivered_at,b.delivered_by,o.table_name,o.status AS order_status FROM batches b JOIN orders o ON o.id=b.order_id WHERE b.token=?',$token);
    if (!$batch) stop(404,'Pedido não encontrado.');
    return $batch+['items'=>orderItems($db,(int)$batch['id'],true)];
}
function customerAccount(PDO $db,string $token): array {
    $order=one($db,'SELECT o.id,o.table_name,o.status,o.subtotal,o.service,o.discount,o.total
        FROM batches b JOIN orders o ON o.id=b.order_id WHERE b.token=?',$token);
    if (!$order) stop(404,'Comanda não encontrada.');
    $items=rows($db,'SELECT i.id,i.name,i.qty,i.price,i.cancelled,b.status AS stage,b.delivered_at
        FROM items i JOIN batches b ON b.id=i.batch_id WHERE b.order_id=? ORDER BY i.id',$order['id']);
    unset($order['id']);
    return $order+['items'=>$items,'partial'=>subtotal($items)];
}
function startNewCustomerOrder(PDO $db,string $token): array {
    $order=one($db,'SELECT o.status FROM batches b JOIN orders o ON o.id=b.order_id WHERE b.token=?',$token);
    if (!$order) stop(404,'Comanda não encontrada.');
    if ($order['status']!=='PAGA') stop(409,'A comanda ainda está em aberto.');
    foreach ($_SESSION['customer_orders'] ?? [] as $table=>$lastOrder) {
        if ($lastOrder===$token) unset($_SESSION['customer_orders'][$table]);
    }
    return ['ok'=>true];
}
function orderList(PDO $db,bool $history,bool $archived=false): array {
    $where=$history ? "o.status!='ABERTA'" : "o.status='ABERTA'";
    if ($history) $where .= $archived ? " AND o.history_archived_at IS NOT NULL" : " AND o.history_archived_at IS NULL";
    $result=rows($db,"SELECT o.*,COALESCE((SELECT SUM(i.price*i.qty) FROM items i JOIN batches b ON b.id=i.batch_id
        WHERE b.order_id=o.id AND i.cancelled=0),0) AS partial FROM orders o WHERE $where ORDER BY o.id DESC");
    foreach ($result as &$order) {
        unset($order['delivery_key']);
        $order['delivery']=json_decode($order['delivery'] ?? 'null',true,512,JSON_THROW_ON_ERROR);
    }
    return $result;
}
function orderDetail(PDO $db,int $id,array $user): array {
    $order=getOrder($db,$id);
    if ($order['status']!=='ABERTA' && $user['role']!=='admin') stop(403,'Acesso reservado à administração.');
    $items=orderItems($db,$id);
    return $order+['items'=>$items,'partial'=>subtotal($items),'payments'=>rows($db,'SELECT method,amount FROM payments WHERE order_id=?',$id)];
}
function changeOrder(PDO $db,int $id): array {
    $order=getOrder($db,$id,true);
    $data=body();
    if (($data['cancel'] ?? false)===true) {
        stmt($db,"UPDATE orders SET status='CANCELADA',ended=? WHERE id=?",nowIso(),$id);
    } else {
        if ($order['delivery']) stop(409,'Pedidos de delivery ou retirada não têm mesa para transferir.');
        stmt($db,'UPDATE orders SET table_name=? WHERE id=?',tableName($db,$data['table'] ?? ''),$id);
    }
    return ['ok'=>true];
}
function editLine(PDO $db,int $id,int $itemId): array {
    getOrder($db,$id,true);
    $item=one($db,'SELECT i.*,b.status,b.customer_name FROM items i JOIN batches b ON b.id=i.batch_id WHERE i.id=? AND b.order_id=? AND i.cancelled=0',$itemId,$id);
    if (!$item) stop(404,'Item não encontrado.');
    $data=body();
    if (($data['cancel'] ?? false)===true) {
        stmt($db,'UPDATE items SET cancelled=1 WHERE id=?',$itemId);
    } else {
        $qty=integer($data['qty'] ?? null,'quantidade',1,99);
        if ($item['status']==='done' && $qty>$item['qty']) {
            $batch=insert($db,'INSERT INTO batches(order_id,token,created,customer_name) VALUES (?,?,?,?)',$id,bin2hex(random_bytes(24)),nowIso(),$item['customer_name']);
            stmt($db,'INSERT INTO items(batch_id,product_id,name,price,image,qty,extras,note) VALUES (?,?,?,?,?,?,?,?)',
                $batch,$item['product_id'],$item['name'],$item['price'],$item['image'],$qty-$item['qty'],$item['extras'],$item['note']);
        } else stmt($db,'UPDATE items SET qty=? WHERE id=?',$qty,$itemId);
    }
    return ['ok'=>true];
}
function pay(PDO $db,int $id): array {
    $order=getOrder($db,$id,true);
    $data=body();
    $config=settings($db);
    $base=subtotal(orderItems($db,$id));
    $tax=($data['service'] ?? false)===true ? intdiv($base*$config['service']+5000,10000) : 0;
    $fee=$order['delivery']['fee'] ?? 0;
    $discount=integer($data['discount'] ?? 0,'desconto',0,$base+$tax+$fee);
    $total=$base+$tax+$fee-$discount;
    if (($data['expected_total'] ?? $total)!==$total) stop(409,'O total mudou. Confira os valores e tente novamente.');
    $payments=$data['payments'] ?? [];
    if (!is_array($payments) || count($payments)<1 || count($payments)>12) stop(400,'Informe a forma de pagamento.');
    $cash=one($db,'SELECT id FROM cash WHERE ended IS NULL')['id'] ?? null;
    $paid=0;
    foreach ($payments as $payment) {
        if (!is_array($payment) || !in_array($payment['method'] ?? '',$config['methods'],true)) stop(400,'Forma de pagamento indisponível.');
        $amount=integer($payment['amount'] ?? null,'valor pago',$total ? 1 : 0,$total);
        stmt($db,'INSERT INTO payments(order_id,cash_id,method,amount) VALUES (?,?,?,?)',$id,$cash,$payment['method'],$amount);
        $paid+=$amount;
    }
    if ($paid!==$total) stop(400,'A soma dos pagamentos deve ser igual ao total.');
    stmt($db,"UPDATE orders SET status='PAGA',ended=?,subtotal=?,service=?,discount=?,total=? WHERE id=?",
        nowIso(),$base,$tax,$discount,$total,$id);
    return ['ok'=>true];
}
function kitchen(PDO $db): array {
    $batches=rows($db,"SELECT b.id,b.status,b.created,b.delivered_at,b.delivered_by,b.customer_name,o.code,o.table_name,(o.delivery IS NOT NULL) AS is_delivery,o.id AS order_id FROM batches b JOIN orders o ON o.id=b.order_id
        WHERE o.status='ABERTA' ORDER BY b.id DESC");
    foreach ($batches as &$batch) $batch['items']=array_values(array_filter(orderItems($db,(int)$batch['id'],true),fn($item)=>!$item['cancelled']));
    return ['batches'=>array_values(array_filter($batches,fn($batch)=>$batch['items'])),'settings'=>settings($db)];
}
function kitchenAdvance(PDO $db,int $id): array {
    $batch=one($db,'SELECT * FROM batches WHERE id=?',$id);
    if (!$batch) stop(404,'Pedido não encontrado.');
    getOrder($db,(int)$batch['order_id'],true);
    $status=body()['status'] ?? null;
    if (!$status || (['new'=>'prep','prep'=>'done'][$batch['status']] ?? null)!==$status) stop(409,'A etapa do pedido já mudou.');
    stmt($db,'UPDATE batches SET status=? WHERE id=?',$status,$id);
    return ['ok'=>true];
}

function confirmDelivery(PDO $db,array $batch,string $by): array {
    if ($batch['delivered_at'] !== null) return ['ok'=>true];
    if ($batch['order_status'] !== 'ABERTA' || $batch['status'] !== 'done'
        || !one($db,'SELECT id FROM items WHERE batch_id=? AND cancelled=0 LIMIT 1',$batch['id'])) {
        stop(409,'A confirmação fica disponível quando o pedido está pronto e a comanda está aberta.');
    }
    stmt($db,'UPDATE batches SET delivered_at=?,delivered_by=? WHERE id=? AND delivered_at IS NULL',
        nowIso(),$by,$batch['id']);
    return ['ok'=>true];
}

function staffDelivery(PDO $db,int $id): array {
    $batch=one($db,'SELECT b.*,o.status AS order_status FROM batches b JOIN orders o ON o.id=b.order_id WHERE b.id=?',$id);
    if (!$batch) stop(404,'Pedido não encontrado.');
    return confirmDelivery($db,$batch,'staff');
}
