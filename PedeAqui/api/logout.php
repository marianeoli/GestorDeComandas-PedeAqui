<?php
/**
 * POST api/logout.php   corpo JSON: {}
 * Encerra a sessão do funcionário.
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

exigir_metodo('POST');
corpo_json();

iniciar_sessao();
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'httponly' => true, 'samesite' => 'Lax']);
}
session_destroy();

responder(200, ['ok' => true]);
