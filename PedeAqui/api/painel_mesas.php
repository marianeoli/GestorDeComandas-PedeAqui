<?php
/**
 * GET api/painel_mesas.php   (exige login)
 * Mesas com o qr_token de cada uma, para a equipe gerar e imprimir os QR Codes.
 * O token só é entregue a quem está logado.
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

exigir_metodo('GET');
exigir_login();

$mesas = [];
foreach (pdo()->query('SELECT id, numero, qr_token FROM mesas ORDER BY numero')->fetchAll() as $m) {
    $mesas[] = ['id' => (int) $m['id'], 'numero' => (int) $m['numero'], 'qr_token' => $m['qr_token']];
}

responder(200, ['mesas' => $mesas]);
