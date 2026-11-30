<?php
/**
 * GET api/painel_pedidos.php   (exige login)
 * Pedidos abertos para o kanban da cozinha, já com os contadores das abas.
 * Colunas: Novos Pedidos = recebido | Em Preparo = em_preparo | Prontos / Entregues = pronto, entregue.
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

exigir_metodo('GET');
$funcionario = exigir_login();

$linhas = pdo()->query(
    "SELECT p.id, m.numero AS mesa, p.status, p.observacao, p.origem, p.criado_em, NOW() AS agora
     FROM pedidos p
     JOIN mesas m ON m.id = p.mesa_id
     WHERE p.status IN ('recebido', 'em_preparo', 'pronto', 'entregue')
     ORDER BY p.criado_em, p.id"
)->fetchAll();

$itens = itens_dos_pedidos(array_map(fn($l) => (int) $l['id'], $linhas));
$limiteAtraso = (int) (config()['minutos_atraso'] ?? 10) * 60;

$pedidos = [];
$contadores = ['todos' => 0, 'pendentes' => 0, 'em_producao' => 0, 'finalizados' => 0];

foreach ($linhas as $l) {
    $segundos = segundos_entre($l['criado_em'], $l['agora']);

    $pedidos[] = [
        'id'                  => (int) $l['id'],
        'mesa'                => (int) $l['mesa'],
        'status'              => $l['status'],
        'origem'              => $l['origem'],
        'observacao'          => $l['observacao'],
        'segundos_decorridos' => $segundos,
        'atrasado'            => $l['status'] === 'em_preparo' && $segundos > $limiteAtraso,
        'itens'               => $itens[(int) $l['id']] ?? [],
    ];

    $contadores['todos']++;
    if ($l['status'] === 'recebido') {
        $contadores['pendentes']++;
    } elseif ($l['status'] === 'em_preparo') {
        $contadores['em_producao']++;
    } else {
        $contadores['finalizados']++;
    }
}

responder(200, [
    'funcionario' => $funcionario['nome'],
    'contadores'  => $contadores,
    'pedidos'     => $pedidos,
]);
