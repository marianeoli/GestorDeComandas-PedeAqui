<?php
declare(strict_types=1);

function brazilPhone(mixed $input,string $label): string {
    $value=stringVal($input,$label,false,40);
    if (!preg_match('/^[+\d().\s-]+$/D',$value)) stop(400,"Confira o campo $label.");
    $number=preg_replace('/\D/','',$value);
    if (strlen($number)>=12 && substr($number,0,2)==='55') $number=substr($number,2);
    if (!preg_match('/^[1-9]\d{9,10}$/D',$number)) stop(400,"Informe $label com DDD.");
    return $number;
}

function deliveryReceipt(PDO $db,array $order,array $info): array {
    $items=orderItems($db,(int)$order['id']);
    return [
        'code'=>$order['code'],'customer'=>$order['customer'],'delivery'=>$info,
        'items'=>array_map(fn($item)=>[
            'name'=>$item['name'],'qty'=>$item['qty'],'price'=>$item['price'],
            'extras'=>$item['extras'],'note'=>$item['note'],
        ],$items),
        'subtotal'=>subtotal($items),
    ];
}

function submitDelivery(PDO $db): array {
    $data=body();
    $key=stringVal($data['key'] ?? null,'pedido',false,48);
    if (!preg_match('/^[a-f0-9]{48}$/D',$key)) stop(400,'Identificador do pedido inválido.');
    $previous=one($db,'SELECT id,code,customer,delivery FROM orders WHERE delivery_key=?',$key);
    if ($previous) return deliveryReceipt($db,$previous,json_decode($previous['delivery'],true,512,JSON_THROW_ON_ERROR));

    $config=settings($db);
    $delivery=$config['delivery_config'];
    if (!$delivery['open'] || !$delivery['whatsapp']) stop(409,'O delivery está fechado agora.');
    $name=stringVal($data['name'] ?? null,'nome',false,100);
    $phone=brazilPhone($data['phone'] ?? null,'telefone ou WhatsApp');
    $type=$data['type'] ?? '';
    if (!in_array($type,['delivery','pickup'],true)) stop(400,'Escolha entrega ou retirada.');
    $method=$data['method'] ?? '';
    if (!in_array($method,$config['methods'],true)) stop(400,'Escolha uma forma de pagamento disponível.');
    $address=null;
    if ($type==='delivery') {
        $fields=$data['address'] ?? null;
        if (!is_array($fields)) stop(400,'Informe o endereço da entrega.');
        $address=[
            'street'=>stringVal($fields['street'] ?? null,'rua',false,120),
            'number'=>stringVal($fields['number'] ?? null,'número',false,20),
            'district'=>stringVal($fields['district'] ?? null,'bairro',false,80),
            'reference'=>stringVal($fields['reference'] ?? '','complemento ou referência',true,150),
        ];
    }
    $change=$method==='Dinheiro' && isset($data['change']) ? integer($data['change'],'troco',1,100000000) : null;
    $fee=$type==='delivery' ? $delivery['fee'] : 0;
    $expected=integer($data['expected_total'] ?? null,'total do pedido',0,PHP_INT_MAX);
    $info=['type'=>$type,'phone'=>$phone,'address'=>$address,'method'=>$method,'change'=>$change,'fee'=>$fee,'whatsapp'=>$delivery['whatsapp']];
    $id=openOrder($db,$name,$type==='delivery' ? 'Delivery' : 'Balcão/Retirada','D-'.strtoupper(bin2hex(random_bytes(5))));
    stmt($db,'UPDATE orders SET delivery=?,delivery_key=? WHERE id=?',jsonData($info),$key,$id);
    addBatch($db,$id,$data['items'] ?? [],null,$name);
    $receipt=deliveryReceipt($db,getOrder($db,$id),$info);
    $total=$receipt['subtotal']+$fee;
    if ($receipt['subtotal']<$delivery['minimum']) stop(400,'O subtotal está abaixo do valor mínimo do pedido.');
    if ($total!==$expected) stop(409,'Os valores mudaram. Confira o carrinho antes de enviar.');
    if ($change!==null && $change<$total) stop(400,'O valor para troco precisa cobrir o total do pedido.');
    return $receipt;
}
