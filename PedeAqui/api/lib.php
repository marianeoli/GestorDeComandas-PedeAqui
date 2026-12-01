<?php
/**
 * PedeAqui - biblioteca compartilhada da API.
 * Funções usadas pelos arquivos da pasta api/ (cardapio.php, pedido.php, login.php, painel_*.php).
 */
declare(strict_types=1);

// Datas do banco são comparadas entre si (NOW() x criado_em), então o fuso do PHP só precisa ser constante.
date_default_timezone_set('UTC');

/* =========================================================
   1. RESPOSTAS JSON
========================================================= */

function responder(int $codigo, array $dados)
{
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    exit;
}

function falhar(int $codigo, string $mensagem)
{
    responder($codigo, ['erro' => $mensagem]);
}

// Qualquer erro inesperado (ex.: banco fora do ar) vira 500 genérico; o detalhe vai só para o log do servidor.
set_exception_handler(function (Throwable $e) {
    error_log('[PedeAqui] ' . get_class($e) . ': ' . $e->getMessage());
    // Quem testa no PRÓPRIO computador (localhost) vê o motivo real na tela, para achar o problema
    // (ex.: usuário/senha do banco errados, banco não importado). Para os demais fica a mensagem genérica,
    // pois detalhes do banco não devem aparecer para os clientes.
    $local = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
    falhar(500, $local
        ? 'Erro no servidor: ' . $e->getMessage()
        : 'Erro interno. Tente novamente em instantes.');
});

function exigir_metodo(string ...$permitidos): void
{
    $metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($metodo, $permitidos, true)) {
        header('Allow: ' . implode(', ', $permitidos));
        falhar(405, 'Método não permitido.');
    }
}

/**
 * Lê o corpo da requisição como JSON.
 * Exigir "application/json" também protege contra CSRF: um formulário de outro site
 * não consegue enviar esse tipo de conteúdo sem a permissão do navegador (preflight).
 */
function corpo_json(): array
{
    $tipo = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($tipo, 'application/json') !== 0) {
        falhar(415, 'Envie o corpo como application/json.');
    }

    $bruto = file_get_contents('php://input', false, null, 0, 65537);
    if ($bruto === false || strlen($bruto) > 65536) {
        falhar(413, 'Corpo da requisição grande demais.');
    }

    $dados = json_decode($bruto, true);
    if (!is_array($dados)) {
        falhar(400, 'JSON inválido.');
    }
    return $dados;
}

/* =========================================================
   2. CONFIGURAÇÃO E BANCO
========================================================= */

function config(): array
{
    static $cfg = null;
    if ($cfg === null) {
        $arquivo = __DIR__ . '/config.php';
        if (!is_file($arquivo)) {
            error_log('[PedeAqui] api/config.php não existe. Copie config.example.php para config.php.');
            falhar(500, 'Falta o arquivo PedeAqui/api/config.php. Copie o config.example.php para config.php e ajuste a senha do banco.');
        }
        $cfg = require $arquivo;
    }
    return $cfg;
}

function pdo(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $c = config();
        $pdo = new PDO(
            $c['db']['dsn'],
            $c['db']['usuario'] ?? null,
            $c['db']['senha'] ?? null,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]
        );
        if (isset($c['apos_conectar']) && is_callable($c['apos_conectar'])) {
            ($c['apos_conectar'])($pdo);
        }
    }
    return $pdo;
}

/* =========================================================
   3. SESSÃO DO FUNCIONÁRIO
========================================================= */

function iniciar_sessao(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_name('pedeaqui');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => !empty($_SERVER['HTTPS']),
    ]);
    session_start();
}

function funcionario_logado(): ?array
{
    iniciar_sessao();
    if (!isset($_SESSION['func_id'])) {
        return null;
    }
    return ['id' => (int) $_SESSION['func_id'], 'nome' => (string) ($_SESSION['func_nome'] ?? '')];
}

function exigir_login(): array
{
    $funcionario = funcionario_logado();
    if ($funcionario === null) {
        falhar(401, 'Faça login para continuar.');
    }
    return $funcionario;
}

/* =========================================================
   4. VALIDAÇÃO E UTILITÁRIOS
========================================================= */

/** Texto opcional: remove caracteres de controle, apara espaços e rejeita se passar do limite. */
function texto_opcional($valor, int $max, string $campo): ?string
{
    if ($valor === null) {
        return null;
    }
    if (!is_string($valor)) {
        falhar(422, "Campo '$campo' inválido.");
    }
    $limpo = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $valor);
    $limpo = trim($limpo ?? '');
    if ($limpo === '') {
        return null;
    }
    if (mb_strlen($limpo) > $max) {
        falhar(422, "O campo '$campo' passa de $max caracteres.");
    }
    return $limpo;
}

/** Dinheiro em centavos (inteiro) para somar sem erro de ponto flutuante. */
function centavos($valor): int
{
    return (int) round(((float) $valor) * 100);
}

/** Diferença em segundos entre duas datas 'Y-m-d H:i:s' vindas do banco. */
function segundos_entre(string $inicio, string $agora): int
{
    return max(0, strtotime($agora . ' UTC') - strtotime($inicio . ' UTC'));
}

/* =========================================================
   5. MESA (QR CODE)
========================================================= */

function mesa_por_token(string $token): ?array
{
    if (!preg_match('/^[A-Za-z0-9]{16,64}$/', $token)) {
        return null;
    }
    $st = pdo()->prepare('SELECT id, numero FROM mesas WHERE qr_token = ?');
    $st->execute([$token]);
    $mesa = $st->fetch();
    return $mesa ? ['id' => (int) $mesa['id'], 'numero' => (int) $mesa['numero']] : null;
}

/* =========================================================
   6. PEDIDOS
========================================================= */

/**
 * Cria um pedido com seus itens.
 * - O preço de cada item é calculado AQUI, a partir do banco (produto + adicionais escolhidos).
 * - Pedido e itens são gravados numa transação: ou entra tudo, ou nada.
 *
 * $dados: ['observacao' => ?string, 'itens' => [['produto_id'=>int, 'quantidade'=>int,
 *          'adicionais'=>[nomes], 'observacao'=>?string], ...]]
 */
function criar_pedido(int $mesaId, array $dados, string $origem, ?int $funcionarioId): array
{
    $itens = $dados['itens'] ?? null;
    if (!is_array($itens) || $itens !== array_values($itens) || count($itens) === 0) {
        falhar(422, 'O pedido precisa ter pelo menos um item.');
    }
    if (count($itens) > 40) {
        falhar(422, 'Itens demais em um único pedido.');
    }

    $observacaoPedido = texto_opcional($dados['observacao'] ?? null, 255, 'observação do pedido');

    // 1) Quais produtos foram pedidos?
    $ids = [];
    foreach ($itens as $item) {
        if (!is_array($item)) {
            falhar(422, 'Item inválido.');
        }
        $id = filter_var($item['produto_id'] ?? null, FILTER_VALIDATE_INT);
        if ($id === false || $id < 1) {
            falhar(422, 'Produto inválido.');
        }
        $ids[$id] = true;
    }
    $ids = array_keys($ids);

    // 2) Busca no banco só os que estão disponíveis (preço e opções vêm daqui).
    $marcadores = implode(',', array_fill(0, count($ids), '?'));
    $st = pdo()->prepare("SELECT id, nome, preco, opcoes FROM produtos WHERE disponivel = 1 AND id IN ($marcadores)");
    $st->execute($ids);
    $produtos = [];
    foreach ($st->fetchAll() as $p) {
        $produtos[(int) $p['id']] = $p;
    }

    // 3) Valida cada item e calcula o preço unitário (produto + adicionais).
    $linhas = [];
    foreach ($itens as $item) {
        $produtoId = (int) $item['produto_id'];
        if (!isset($produtos[$produtoId])) {
            falhar(422, 'Um dos produtos não está mais disponível.');
        }
        $produto = $produtos[$produtoId];

        $quantidade = filter_var($item['quantidade'] ?? 1, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 99]]);
        if ($quantidade === false) {
            falhar(422, 'Quantidade inválida (use de 1 a 99).');
        }

        $opcoes = json_decode((string) ($produto['opcoes'] ?? '[]'), true);
        $tabelaAdicionais = [];
        if (is_array($opcoes)) {
            foreach ($opcoes as $opcao) {
                if (is_array($opcao) && isset($opcao['nome'])) {
                    $tabelaAdicionais[(string) $opcao['nome']] = centavos($opcao['adicional'] ?? 0);
                }
            }
        }

        $escolhidas = $item['adicionais'] ?? [];
        if (!is_array($escolhidas) || count($escolhidas) > 20) {
            falhar(422, 'Adicionais inválidos.');
        }
        $nomes = [];
        $extra = 0;
        foreach ($escolhidas as $nome) {
            if (!is_string($nome) || !array_key_exists($nome, $tabelaAdicionais)) {
                falhar(422, 'Adicional inválido para "' . $produto['nome'] . '".');
            }
            if (in_array($nome, $nomes, true)) {
                continue;
            }
            $nomes[] = $nome;
            $extra += $tabelaAdicionais[$nome];
        }

        $unitario = centavos($produto['preco']) + $extra;
        $linhas[] = [
            'produto_id'     => $produtoId,
            'quantidade'     => $quantidade,
            'preco_unitario' => number_format($unitario / 100, 2, '.', ''),
            'personalizacao' => $nomes ? json_encode($nomes, JSON_UNESCAPED_UNICODE) : null,
            'observacao'     => texto_opcional($item['observacao'] ?? null, 200, 'observação do item'),
            'subtotal'       => $unitario * $quantidade,
        ];
    }

    // 4) Grava tudo numa transação.
    $pdo = pdo();
    $pdo->beginTransaction();
    try {
        $pdo->prepare('INSERT INTO pedidos (mesa_id, funcionario_id, observacao, origem) VALUES (?, ?, ?, ?)')
            ->execute([$mesaId, $funcionarioId, $observacaoPedido, $origem]);
        $pedidoId = (int) $pdo->lastInsertId();

        $inserir = $pdo->prepare(
            'INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, preco_unitario, personalizacao, observacao)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $totalCentavos = 0;
        foreach ($linhas as $l) {
            $inserir->execute([$pedidoId, $l['produto_id'], $l['quantidade'], $l['preco_unitario'], $l['personalizacao'], $l['observacao']]);
            $totalCentavos += $l['subtotal'];
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }

    return ['id' => $pedidoId, 'status' => 'recebido', 'total' => $totalCentavos / 100];
}

/**
 * Itens de vários pedidos de uma vez (evita uma consulta por pedido).
 * Retorna [pedido_id => [item, item, ...]].
 */
function itens_dos_pedidos(array $pedidoIds): array
{
    if (count($pedidoIds) === 0) {
        return [];
    }
    $marcadores = implode(',', array_fill(0, count($pedidoIds), '?'));
    $st = pdo()->prepare(
        "SELECT i.pedido_id, i.quantidade, i.preco_unitario, i.personalizacao, i.observacao, pr.nome AS produto
         FROM itens_pedido i
         JOIN produtos pr ON pr.id = i.produto_id
         WHERE i.pedido_id IN ($marcadores)
         ORDER BY i.id"
    );
    $st->execute(array_values($pedidoIds));

    $porPedido = [];
    foreach ($st->fetchAll() as $linha) {
        $personalizacao = json_decode((string) ($linha['personalizacao'] ?? ''), true);
        $porPedido[(int) $linha['pedido_id']][] = [
            'produto'        => $linha['produto'],
            'quantidade'     => (int) $linha['quantidade'],
            'preco_unitario' => (float) $linha['preco_unitario'],
            'personalizacao' => is_array($personalizacao) ? array_values($personalizacao) : [],
            'observacao'     => $linha['observacao'],
        ];
    }
    return $porPedido;
}

function total_dos_itens(array $itens): float
{
    $centavos = 0;
    foreach ($itens as $item) {
        $centavos += centavos($item['preco_unitario']) * $item['quantidade'];
    }
    return $centavos / 100;
}
