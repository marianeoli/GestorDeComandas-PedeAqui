<?php
/**
 * Configuração da API do PedeAqui.
 *
 * COMO USAR:
 *   1. Copie este arquivo para "config.php" (na mesma pasta).
 *   2. Se o seu MySQL tem senha ou outro usuário, ajuste 'usuario' e 'senha' abaixo.
 *   3. O "config.php" já está no .gitignore: NUNCA suba ele para o GitHub.
 */
return [

    'db' => [
        'dsn'     => 'mysql:host=localhost;dbname=pedeaqui;charset=utf8mb4',
        // XAMPP padrão: usuário "root" e senha vazia. Funciona direto para testar no seu computador.
        'usuario' => 'root',
        'senha'   => '',
        // Em um servidor de verdade, NÃO use o root: crie um usuário só para o site
        // (README, seção "Dicas para o PHP") e coloque o nome e a senha dele aqui.
    ],

    // Um pedido "Em preparo" há mais minutos do que isso aparece como "Atrasado" no painel.
    'minutos_atraso' => 10,

    // Opcional: função executada logo após conectar ao banco.
    // Exemplo para fixar o fuso do MySQL no horário de Brasília:
    // 'apos_conectar' => function (PDO $pdo) { $pdo->exec("SET time_zone = '-03:00'"); },
    'apos_conectar' => null,
];
