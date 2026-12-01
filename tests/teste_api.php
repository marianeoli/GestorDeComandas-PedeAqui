<?php
/**
 * PedeAqui - testes automáticos da API (casos das métricas da Seção 5.4 do Trabalho 1).
 *
 * Uso (com o Apache e o MySQL ligados e os scripts do banco importados):
 *   php tests/teste_api.php
 *   php tests/teste_api.php http://localhost/PedeAqui/api rose senha123 TOKEN_DA_MESA_1
 *
 * Argumentos (todos opcionais): URL da API, login, senha e qr_token de uma mesa.
 * Os padrões são os dos dados de teste (02_dados_teste.sql).
 *
 * ATENÇÃO: o teste cria pedidos de verdade na mesa informada e os cancela/encerra no final.
 * Rode só em banco de teste.
 *
 * A saída tem as colunas do modelo de relatório de testes: Caso | Esperado | Obtido | Status.
 * O código de saída é 0 se tudo passou e 1 se algo falhou.
 */
declare(strict_types=1);

$base   = rtrim($argv[1] ?? 'http://localhost/PedeAqui/api', '/');
$login  = $argv[2] ?? 'rose';
$senha  = $argv[3] ?? 'senha123';
$token  = $argv[4] ?? md5('mesa-1-pedeaqui');
$invalido = str_repeat('0', 32);

/* ---------- utilitários ---------- */

$cookie = '';          // sessão do funcionário (vazia = sem login)
$resultados = [];

/** Faz a requisição e devolve [codigo_http, dados_json]. */
function http(string $metodo, string $url, ?array $corpo = null, bool $comSessao = false, ?string $tipo = 'application/json'): array
{
    global $cookie;
    $cabecalhos = [];
    if ($corpo !== null && $tipo !== null) {
        $cabecalhos[] = 'Content-Type: ' . $tipo;
    }
    if ($comSessao && $cookie !== '') {
        $cabecalhos[] = 'Cookie: ' . $cookie;
    }
    $contexto = stream_context_create(['http' => [
        'method' => $metodo,
        'header' => implode("\r\n", $cabecalhos),
        'content' => $corpo !== null ? json_encode($corpo) : '',
        'ignore_errors' => true,
        'timeout' => 15,
    ]]);
    $texto = @file_get_contents($url, false, $contexto);
    if ($texto === false || empty($http_response_header)) {
        fwrite(STDERR, "Não foi possível acessar $url. O Apache está ligado?\n");
        exit(2);
    }
    preg_match('#HTTP/\S+\s+(\d{3})#', $http_response_header[0], $m);
    foreach ($http_response_header as $linha) {
        if (stripos($linha, 'Set-Cookie:') === 0 && $comSessao) {
            $cookie = trim(explode(';', substr($linha, 11))[0]);
        }
    }
    return [(int) $m[1], json_decode($texto, true)];
}

function caso(string $nome, string $esperado, bool $passou, string $obtido): void
{
    global $resultados;
    $resultados[] = [$nome, $esperado, $obtido, $passou ? 'OK' : 'FALHOU'];
}

/** Corta e completa com espaços pelo número de LETRAS (o printf conta bytes e desalinha acentos). */
function coluna(string $s, int $n): string
{
    $s = mb_strlen($s) > $n ? mb_substr($s, 0, $n - 1) . '…' : $s;
    return $s . str_repeat(' ', $n - mb_strlen($s));
}

/* ---------- Funcionalidade: cardápio e QR Code ---------- */

[$c, $d] = http('GET', "$base/cardapio.php?mesa=$token");
$produtos = $d['produtos'] ?? [];
caso('Cardápio carrega com a mesa do QR Code', '200, categorias e produtos, mesa identificada',
    $c === 200 && count($produtos) > 0 && count($d['categorias'] ?? []) > 0 && isset($d['mesa']['numero']),
    "HTTP $c, " . count($produtos) . ' produtos, mesa ' . ($d['mesa']['numero'] ?? '?'));
$mesaNumero = $d['mesa']['numero'] ?? 0;

[$c] = http('GET', "$base/cardapio.php?mesa=$invalido");
caso('QR Code inexistente é recusado', 'HTTP 404', $c === 404, "HTTP $c");

if (count($produtos) === 0) {
    fwrite(STDERR, "Sem produtos no cardápio: os demais testes foram cancelados.\n");
    exit(2);
}
$p1 = $produtos[0];
$comAdicional = null;
foreach ($produtos as $p) {
    if (count($p['adicionais']) > 0 && $p['adicionais'][0]['preco'] > 0) { $comAdicional = $p; break; }
}

/* ---------- Precisão: preço calculado no servidor, entradas inválidas ---------- */

$esperado = $p1['preco'] * 2;
[$c, $d] = http('POST', "$base/pedido.php", [
    'mesa' => $token, 'itens' => [['produto_id' => $p1['id'], 'quantidade' => 2, 'preco_unitario' => 0.01]],
]);
$pedidoCliente = $d['id'] ?? 0;
caso('Cliente não consegue alterar o preço', 'HTTP 201 e total = preço do banco x quantidade',
    $c === 201 && abs(($d['total'] ?? -1) - $esperado) < 0.005,
    "HTTP $c, total " . ($d['total'] ?? '?') . ' (esperado ' . number_format($esperado, 2, '.', '') . ')');

if ($comAdicional) {
    $a = $comAdicional['adicionais'][0];
    $esperadoAd = ($comAdicional['preco'] + $a['preco']) * 1;
    [$c, $d] = http('POST', "$base/pedido.php", [
        'mesa' => $token, 'itens' => [['produto_id' => $comAdicional['id'], 'quantidade' => 1, 'adicionais' => [$a['nome']]]],
    ]);
    $pedidoAd = $d['id'] ?? 0;
    caso('Adicional é somado ao preço', 'total = produto + adicional',
        $c === 201 && abs(($d['total'] ?? -1) - $esperadoAd) < 0.005,
        "HTTP $c, total " . ($d['total'] ?? '?') . ' (esperado ' . number_format($esperadoAd, 2, '.', '') . ')');
}

foreach ([
    'Adicional que não existe é recusado' => ['mesa' => $token, 'itens' => [['produto_id' => $p1['id'], 'quantidade' => 1, 'adicionais' => ['Ouro extra']]]],
    'Quantidade zero é recusada'          => ['mesa' => $token, 'itens' => [['produto_id' => $p1['id'], 'quantidade' => 0]]],
    'Pedido sem itens é recusado'         => ['mesa' => $token, 'itens' => []],
    'Produto inexistente é recusado'      => ['mesa' => $token, 'itens' => [['produto_id' => 999999, 'quantidade' => 1]]],
    'Pedido de mesa inexistente é recusado' => ['mesa' => $invalido, 'itens' => [['produto_id' => $p1['id'], 'quantidade' => 1]]],
] as $nome => $corpo) {
    [$c] = http('POST', "$base/pedido.php", $corpo);
    caso($nome, 'HTTP 404 ou 422 (nada é gravado)', in_array($c, [404, 422], true), "HTTP $c");
}

[$c] = http('POST', "$base/pedido.php", ['mesa' => $token], false, 'text/plain');
caso('Envio fora do formato JSON é recusado (CSRF)', 'HTTP 415', $c === 415, "HTTP $c");

/* ---------- Segurança: proteção por login ---------- */

foreach (['painel_pedidos.php' => 'GET', 'painel_status.php' => 'POST', 'painel_novo_pedido.php' => 'GET', 'painel_mesas.php' => 'GET'] as $arq => $m) {
    [$c] = http($m, "$base/$arq", $m === 'POST' ? ['id' => 1, 'acao' => 'iniciar'] : null);
    caso("Sem login, $arq é bloqueado", 'HTTP 401 (100% dos casos)', $c === 401, "HTTP $c");
}
[$c] = http('POST', "$base/login.php", ['login' => $login, 'senha' => 'senha-errada']);
caso('Senha errada não entra', 'HTTP 401', $c === 401, "HTTP $c");
[$c] = http('POST', "$base/login.php", ['login' => 'ninguem', 'senha' => 'x']);
caso('Usuário inexistente não entra', 'HTTP 401', $c === 401, "HTTP $c");
[$c, $d] = http('POST', "$base/login.php", ['login' => $login, 'senha' => $senha], true);
caso('Login correto entra', 'HTTP 200 e nome do funcionário', $c === 200 && !empty($d['nome']), "HTTP $c, " . ($d['nome'] ?? '?'));

/* ---------- QR Codes: cada mesa tem um token que abre o cardápio daquela mesa ---------- */

[$c, $d] = http('GET', "$base/painel_mesas.php", null, true);
$mesasQr = $d['mesas'] ?? [];
$tokensOk = $c === 200 && count($mesasQr) > 0;
foreach ($mesasQr as $m) {
    [$cm, $dm] = http('GET', "$base/cardapio.php?mesa=" . $m['qr_token']);
    $tokensOk = $tokensOk && $cm === 200 && ($dm['mesa']['numero'] ?? 0) === $m['numero'];
}
caso('Token de cada mesa abre o cardápio da própria mesa', 'todas as mesas: HTTP 200 e número da mesa igual',
    $tokensOk, count($mesasQr) . ' mesas verificadas' . ($tokensOk ? '' : ', alguma falhou'));

/* ---------- Status: sincronia cliente x funcionário (meta: 100%) ---------- */

/** Status do pedido visto pelo CLIENTE (null = não aparece mais, ou seja, encerrado/cancelado). */
function status_para_o_cliente(string $base, string $token, int $id): ?string
{
    [, $d] = http('GET', "$base/pedido.php?mesa=$token&id=$id");
    return $d['pedidos'][0]['status'] ?? null;
}

$ciclo = [['iniciar', 'em_preparo'], ['pronto', 'pronto'], ['entregar', 'entregue']];
[$c] = http('POST', "$base/painel_status.php", ['id' => $pedidoCliente, 'acao' => 'pronto'], true);
caso('Não é possível pular etapas', 'HTTP 409 ao marcar pronto um pedido recém-recebido', $c === 409, "HTTP $c");

foreach ($ciclo as [$acao, $statusEsperado]) {
    [$c] = http('POST', "$base/painel_status.php", ['id' => $pedidoCliente, 'acao' => $acao], true);
    $visto = status_para_o_cliente($base, $token, $pedidoCliente);
    caso("Equipe aplica '$acao' e o cliente vê '$statusEsperado'", "HTTP 200 e cliente vê $statusEsperado",
        $c === 200 && $visto === $statusEsperado, "HTTP $c, cliente vê " . ($visto ?? 'nada'));
}
[$c] = http('POST', "$base/painel_status.php", ['id' => $pedidoCliente, 'acao' => 'encerrar'], true);
$visto = status_para_o_cliente($base, $token, $pedidoCliente);
caso('Encerrar comanda tira o pedido do acompanhamento', 'HTTP 200 e cliente não vê mais o pedido', $c === 200 && $visto === null, "HTTP $c, cliente vê " . ($visto ?? 'nada'));
[$c] = http('POST', "$base/painel_status.php", ['id' => $pedidoCliente, 'acao' => 'iniciar'], true);
caso('Pedido encerrado não volta atrás', 'HTTP 409', $c === 409, "HTTP $c");
[$c] = http('POST', "$base/painel_status.php", ['id' => $pedidoCliente, 'acao' => 'apagar'], true);
caso('Ação desconhecida é recusada', 'HTTP 422', $c === 422, "HTTP $c");

/* ---------- Fluxo assistido (PCGDP-4) e painel ---------- */

[, $d] = http('GET', "$base/painel_novo_pedido.php", null, true);
$mesaId = 0;
foreach ($d['mesas'] ?? [] as $m) { if ($m['numero'] === $mesaNumero) { $mesaId = $m['id']; } }
[$c, $d] = http('POST', "$base/painel_novo_pedido.php", ['mesa_id' => $mesaId, 'observacao' => 'teste automático', 'itens' => [['produto_id' => $p1['id'], 'quantidade' => 1]]], true);
$pedidoEquipe = $d['id'] ?? 0;
[, $painel] = http('GET', "$base/painel_pedidos.php", null, true);
$noPainel = null;
foreach ($painel['pedidos'] ?? [] as $ped) { if ($ped['id'] === $pedidoEquipe) { $noPainel = $ped; } }
caso('Equipe faz pedido pelo cliente', 'HTTP 201, aparece no painel com origem "funcionario"',
    $c === 201 && ($noPainel['origem'] ?? '') === 'funcionario',
    "HTTP $c, origem " . ($noPainel['origem'] ?? 'não apareceu'));

$soma = ($painel['contadores']['pendentes'] ?? -1) + ($painel['contadores']['em_producao'] ?? -1) + ($painel['contadores']['finalizados'] ?? -1);
caso('Contadores das abas fecham com o total', 'Pendentes + Em produção + Finalizados = Todos',
    $soma === ($painel['contadores']['todos'] ?? -2), "soma $soma, todos " . ($painel['contadores']['todos'] ?? '?'));

/* ---------- Desempenho: resposta em até 3 s em 95% das vezes ---------- */

$tempos = [];
for ($i = 0; $i < 20; $i++) {
    $t = microtime(true);
    http('GET', "$base/cardapio.php?mesa=$token");
    $tempos[] = microtime(true) - $t;
}
sort($tempos);
$p95 = $tempos[(int) ceil(0.95 * count($tempos)) - 1];
$dentro = count(array_filter($tempos, fn($s) => $s <= 3.0)) / count($tempos);
caso('Tempo de resposta do cardápio', '95% das 20 requisições em até 3 s', $dentro >= 0.95, sprintf('%.0f%% em até 3 s (p95 = %.0f ms)', $dentro * 100, $p95 * 1000));

/* ---------- Limpeza: não deixa pedidos de teste abertos no painel ---------- */

foreach (array_filter([$pedidoEquipe, $pedidoAd ?? 0]) as $id) {
    http('POST', "$base/painel_status.php", ['id' => $id, 'acao' => 'cancelar'], true);
}
[$c] = http('POST', "$base/logout.php", [], true);
[$c2] = http('GET', "$base/painel_pedidos.php", null, true);
caso('Sair encerra a sessão', 'logout 200 e painel volta a exigir login (401)', $c === 200 && $c2 === 401, "logout HTTP $c, painel HTTP $c2");

/* ---------- Relatório ---------- */

$falhas = 0;
echo coluna('#', 3), ' ', coluna('Caso', 58), ' ', coluna('Esperado', 52), ' ', coluna('Obtido', 40), " Status\n";
echo str_repeat('-', 170) . "\n";
foreach ($resultados as $i => [$nome, $esp, $obt, $st]) {
    if ($st !== 'OK') { $falhas++; }
    echo coluna((string) ($i + 1), 3), ' ', coluna($nome, 58), ' ', coluna($esp, 52), ' ', coluna($obt, 40), " $st\n";
}
echo str_repeat('-', 170) . "\n";
printf("%d de %d casos OK%s\n", count($resultados) - $falhas, count($resultados), $falhas ? " — $falhas FALHOU" : '');
exit($falhas ? 1 : 0);
