<?php
/**
 * POST api/painel_status.php   (exige login)   corpo JSON: { "id": 12, "acao": "iniciar" }
 *
 * Ciclo do Relatório 2: recebido -> em_preparo -> pronto -> entregue -> encerrado (e cancelado).
 * Botões do painel: "Iniciar Preparo" (iniciar), "Marcar como Pronto" (pronto), "Encerrar Comanda" (encerrar).
 *
 * A condição "AND status IN (...)" do UPDATE impede pular etapas e atualizar duas vezes
 * (ex.: dois funcionários clicando ao mesmo tempo): só o primeiro consegue.
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

const ACOES = [
    'iniciar'  => ['de' => ['recebido'],                                   'para' => 'em_preparo'],
    'pronto'   => ['de' => ['em_preparo'],                                 'para' => 'pronto'],
    'entregar' => ['de' => ['pronto'],                                     'para' => 'entregue'],
    'encerrar' => ['de' => ['pronto', 'entregue'],                         'para' => 'encerrado'],
    'cancelar' => ['de' => ['recebido', 'em_preparo', 'pronto', 'entregue'], 'para' => 'cancelado'],
];

exigir_metodo('POST');
$funcionario = exigir_login();
$dados = corpo_json();

$id = filter_var($dados['id'] ?? null, FILTER_VALIDATE_INT);
$acao = is_string($dados['acao'] ?? null) ? $dados['acao'] : '';

if ($id === false || $id < 1 || !isset(ACOES[$acao])) {
    falhar(422, 'Pedido ou ação inválidos.');
}

$regra = ACOES[$acao];
$marcadores = implode(',', array_fill(0, count($regra['de']), '?'));

$st = pdo()->prepare("UPDATE pedidos SET status = ?, funcionario_id = ? WHERE id = ? AND status IN ($marcadores)");
$st->execute(array_merge([$regra['para'], $funcionario['id'], $id], $regra['de']));

if ($st->rowCount() === 0) {
    falhar(409, 'Este pedido não está mais nessa etapa (talvez outra pessoa já o tenha atualizado). A tela será atualizada.');
}

responder(200, ['id' => $id, 'status' => $regra['para']]);
