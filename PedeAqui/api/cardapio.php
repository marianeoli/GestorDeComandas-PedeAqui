<?php
/**
 * GET api/cardapio.php[?mesa=TOKEN]
 * Cardápio para o cliente: só produtos disponíveis, com as opções de personalização.
 * Se vier ?mesa=TOKEN (lido do QR Code), valida a mesa e devolve o número dela.
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

exigir_metodo('GET');

$mesa = null;
if (isset($_GET['mesa'])) {
    $mesa = mesa_por_token((string) $_GET['mesa']);
    if ($mesa === null) {
        falhar(404, 'Mesa não encontrada. Leia o QR Code da sua mesa novamente.');
    }
}

$pdo = pdo();

$produtos = [];
foreach ($pdo->query(
    'SELECT id, categoria_id, nome, descricao, preco, foto, opcoes
     FROM produtos WHERE disponivel = 1 ORDER BY nome'
)->fetchAll() as $p) {

    $adicionais = [];
    $opcoes = json_decode((string) ($p['opcoes'] ?? ''), true);
    if (is_array($opcoes)) {
        foreach ($opcoes as $opcao) {
            if (is_array($opcao) && isset($opcao['nome'])) {
                $adicionais[] = ['nome' => (string) $opcao['nome'], 'preco' => (float) ($opcao['adicional'] ?? 0)];
            }
        }
    }

    $produtos[] = [
        'id'           => (int) $p['id'],
        'categoria_id' => (int) $p['categoria_id'],
        'nome'         => $p['nome'],
        'descricao'    => (string) ($p['descricao'] ?? ''),
        'preco'        => (float) $p['preco'],
        'imagem'       => (string) ($p['foto'] ?? ''),
        'adicionais'   => $adicionais,
    ];
}

// Só mostra as abas de categorias que têm pelo menos um produto disponível.
$comProduto = array_flip(array_column($produtos, 'categoria_id'));
$categorias = [];
foreach ($pdo->query('SELECT id, nome FROM categorias ORDER BY ordem, id')->fetchAll() as $c) {
    if (isset($comProduto[(int) $c['id']])) {
        $categorias[] = ['id' => (int) $c['id'], 'nome' => $c['nome']];
    }
}

responder(200, ['mesa' => $mesa, 'categorias' => $categorias, 'produtos' => $produtos]);
