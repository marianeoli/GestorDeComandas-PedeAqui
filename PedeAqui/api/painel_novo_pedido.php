<?php
/**
 * Fluxo ASSISTIDO (PCGDP-4): o funcionário faz o pedido pelo cliente. (exige login)
 *
 * GET  api/painel_novo_pedido.php
 *      -> { mesas: [ { id, numero } ] }  (para o funcionário escolher a mesa)
 *
 * POST api/painel_novo_pedido.php   corpo JSON: { "mesa_id": 3, "observacao": "...", "itens": [ ... ] }
 *      mesmo formato de itens do pedido do cliente; grava com origem = 'funcionario'.
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

exigir_metodo('GET', 'POST');
$funcionario = exigir_login();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $mesas = [];
    foreach (pdo()->query('SELECT id, numero FROM mesas ORDER BY numero')->fetchAll() as $m) {
        $mesas[] = ['id' => (int) $m['id'], 'numero' => (int) $m['numero']];
    }
    responder(200, ['mesas' => $mesas]);
}

$dados = corpo_json();

$mesaId = filter_var($dados['mesa_id'] ?? null, FILTER_VALIDATE_INT);
if ($mesaId === false || $mesaId < 1) {
    falhar(422, 'Escolha a mesa.');
}
$st = pdo()->prepare('SELECT id FROM mesas WHERE id = ?');
$st->execute([$mesaId]);
if (!$st->fetch()) {
    falhar(404, 'Mesa não encontrada.');
}

responder(201, criar_pedido($mesaId, $dados, 'funcionario', $funcionario['id']));
