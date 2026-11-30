<?php
/**
 * POST api/login.php   corpo JSON: { "login": "rose", "senha": "..." }
 * Confere a senha com password_verify() contra o hash guardado em funcionarios.senha_hash.
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

exigir_metodo('POST');
$dados = corpo_json();

$login = is_string($dados['login'] ?? null) ? trim($dados['login']) : '';
$senha = is_string($dados['senha'] ?? null) ? $dados['senha'] : '';

if ($login === '' || $senha === '' || strlen($login) > 50 || strlen($senha) > 200) {
    falhar(422, 'Informe usuário e senha.');
}

$st = pdo()->prepare('SELECT id, nome, senha_hash FROM funcionarios WHERE login = ?');
$st->execute([$login]);
$funcionario = $st->fetch();

// Se o usuário não existe, ainda assim gasta o mesmo tempo de uma conferência de senha,
// para não revelar (pelo tempo de resposta) quais logins existem.
$hash = $funcionario ? $funcionario['senha_hash'] : password_hash('sem-usuario', PASSWORD_DEFAULT);
$confere = password_verify($senha, $hash);

if (!$funcionario || !$confere) {
    usleep(400000); // pequena espera para atrapalhar tentativas em massa
    falhar(401, 'Usuário ou senha incorretos.');
}

iniciar_sessao();
session_regenerate_id(true); // evita fixação de sessão
$_SESSION['func_id']   = (int) $funcionario['id'];
$_SESSION['func_nome'] = (string) $funcionario['nome'];

responder(200, ['nome' => $funcionario['nome']]);
