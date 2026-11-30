<?php
/**
 * Configuração da API do PedeAqui.
 *
 * COMO USAR:
 *   1. Copie este arquivo para "config.php" (na mesma pasta).
 *   2. Troque a senha abaixo pela do usuário do banco.
 *   3. O "config.php" já está no .gitignore: NUNCA suba ele para o GitHub.
 */
return [

    'db' => [
        'dsn'     => 'mysql:host=localhost;dbname=pedeaqui;charset=utf8mb4',
        // Usuário próprio da aplicação (veja o README, seção "Dicas para o PHP").
        'usuario' => 'pedeaqui_app',
        'senha'   => 'troque-esta-senha',
    ],

    // Um pedido "Em preparo" há mais minutos do que isso aparece como "Atrasado" no painel.
    'minutos_atraso' => 10,

    // Opcional: função executada logo após conectar ao banco.
    // Exemplo para fixar o fuso do MySQL no horário de Brasília:
    // 'apos_conectar' => function (PDO $pdo) { $pdo->exec("SET time_zone = '-03:00'"); },
    'apos_conectar' => null,
];
