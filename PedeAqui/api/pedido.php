<?php
/**
 * Pedidos do CLIENTE (identificado pela mesa do QR Code, sem login).
 *
 * POST api/pedido.php   corpo JSON: { "mesa": "TOKEN", "observacao": "...",
 *                                     "itens": [ { "produto_id": 1, "quantidade": 2,
 *                                                  "adicionais": ["Bacon extra"], "observacao": "sem cebola" } ] }
 *      -> 201 { id, status, total }
 *
 * GET  api/pedido.php?mesa=TOKEN[&id=N]
 *      -> pedidos em andamento da mesa (ou só o de id N), com status e tempo decorrido.
 *         O cliente consulta isto a cada poucos segundos na tela "Acompanhamento do pedido".
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

exigir_metodo('GET', 'POST');

/* ---------- POST: criar pedido ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $dados = corpo_json();

    $mesa = mesa_por_token((string) ($dados['mesa'] ?? ''));
    if ($mesa === null) {
        falhar(404, 'Mesa não encontrada. Leia o QR Code da sua mesa novamente.');
    }

    responder(201, criar_pedido($mesa['id'], $dados, 'cliente', null));
}

/* ---------- GET: acompanhar pedidos da mesa ---------- */
$mesa = mesa_por_token((string) ($_GET['mesa'] ?? ''));
if ($mesa === null) {
    falhar(404, 'Mesa não encontrada.');
}

$sql = "SELECT id, status, criado_em, NOW() AS agora
        FROM pedidos
        WHERE mesa_id = ? AND status NOT IN ('encerrado', 'cancelado')";
$parametros = [$mesa['id']];
if (isset($_GET['id'])) {
    $id = filter_var($_GET['id'], FILTER_VALIDATE_INT);
    if ($id === false || $id < 1) {
        falhar(422, 'Pedido inválido.');
    }
    $sql .= ' AND id = ?';
    $parametros[] = $id;
}
$sql .= ' ORDER BY criado_em, id';

$st = pdo()->prepare($sql);
$st->execute($parametros);
$linhas = $st->fetchAll();

$itens = itens_dos_pedidos(array_map(fn($l) => (int) $l['id'], $linhas));

$pedidos = [];
foreach ($linhas as $l) {
    $id = (int) $l['id'];
    $itensDoPedido = $itens[$id] ?? [];
    $pedidos[] = [
        'id'                  => $id,
        'status'              => $l['status'],
        'segundos_decorridos' => segundos_entre($l['criado_em'], $l['agora']),
        'total'               => total_dos_itens($itensDoPedido),
        'itens'               => $itensDoPedido,
    ];
}

responder(200, ['mesa' => $mesa, 'pedidos' => $pedidos]);
