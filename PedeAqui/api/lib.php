<?php
declare(strict_types=1);

const METHODS = ['Pix','Dinheiro','Crédito','Débito'];
const VALID_ROLES = ['admin','staff'];

final class HttpFailure extends RuntimeException {}

function stop(int $status, string $message): void {
    throw new HttpFailure($message, $status);
}

function connect(): PDO {
    $file = __DIR__ . '/config.php';
    if (!is_file($file)) stop(503, 'Copie api/config.example.php para api/config.php e configure o MySQL.');
    $config = require $file;
    return new PDO($config['db']['dsn'], $config['db']['usuario'], $config['db']['senha'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_STRINGIFY_FETCHES => false,
    ]);
}

function stmt(PDO $db, string $sql, mixed ...$params): PDOStatement {
    $query = $db->prepare($sql);
    $query->execute($params);
    return $query;
}
function rows(PDO $db, string $sql, mixed ...$params): array {
    return stmt($db, $sql, ...$params)->fetchAll();
}
function one(PDO $db, string $sql, mixed ...$params): ?array {
    return stmt($db, $sql, ...$params)->fetch() ?: null;
}
function insert(PDO $db, string $sql, mixed ...$params): int {
    stmt($db, $sql, ...$params);
    return (int) $db->lastInsertId();
}
function jsonData(mixed $value): string {
    return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
}
function body(): array {
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
        stop(415, 'Envie os dados em JSON.');
    }
    $raw = file_get_contents('php://input', false, null, 0, 131073);
    if (strlen($raw) > 131072) stop(413, 'Dados excedem o tamanho permitido.');
    $value = json_decode($raw, true);
    if (!is_array($value) || substr(ltrim($raw), 0, 1) !== '{') stop(400, 'Dados inválidos.');
    return $value;
}
function stringVal(mixed $value, string $label, bool $empty = false, int $max = 200): string {
    if (!is_string($value)) stop(400, "Confira o campo $label.");
    $value = trim($value);
    if ((!$empty && $value === '') || preg_match_all('/./us', $value) > $max) stop(400, "Confira o campo $label.");
    return $value;
}
function integer(mixed $value, string $label, int $min = 0, int $max = 100000000): int {
    if (!is_int($value) || $value < $min || $value > $max) stop(400, "Confira o campo $label.");
    return $value;
}
function strings(mixed $values, string $label): array {
    if (!is_array($values) || count($values) > 30) stop(400, "Confira o campo $label.");
    return array_values(array_unique(array_map(fn($value) => stringVal($value, $label), $values)));
}
function imageUrl(mixed $value): string {
    $url = stringVal($value,'imagem',true,2000);
    if ($url && !preg_match('~^(https?://|/assets/menu/[a-z0-9-]+\.(png|webp)$)~D', $url)) {
        stop(400, 'Informe uma URL HTTP ou HTTPS para a imagem.');
    }
    return $url;
}
function nowIso(): string {
    return (new DateTimeImmutable('now',new DateTimeZone('America/Sao_Paulo')))->format('Y-m-d\TH:i:s.vP');
}
function tableName(PDO $db, mixed $value, bool $acceptToken = false): string {
    $name = stringVal($value,'mesa',false,64);
    if (strtolower($name) === 'balcão/retirada') return 'Balcão/Retirada';
    if ($acceptToken && preg_match('/^[a-f0-9]{30,32}$/iD',$name)) {
        $legacy = one($db,'SELECT numero FROM mesas WHERE qr_token=?',$name);
        if (!$legacy) stop(400,'QR Code de mesa inválido.');
        $name = (string) $legacy['numero'];
    }
    if (!preg_match('/^[0-9]{1,10}$/D',$name) || (int) $name < 1) stop(400,'Informe uma mesa válida.');
    return str_pad((string)(int)$name, 2, '0', STR_PAD_LEFT);
}
function account(PDO $db, string $role = 'staff'): array {
    $user = one($db,'SELECT id,name,email,role,active FROM users WHERE id=? AND active=1',$_SESSION['uid'] ?? 0);
    if (!$user) stop(401,'Entre com sua conta da equipe.');
    if ($role === 'admin' && $user['role'] !== 'admin') stop(403,'Acesso reservado à administração.');
    return $user;
}
function withTransaction(PDO $db, bool $write, callable $handler): mixed {
    $lock = null;
    if ($write) {
        // Serializa operações que leem e alteram a mesma comanda ou caixa, mesmo de celulares diferentes.
        $database = one($db,'SELECT DATABASE() AS name')['name'];
        $lock = 'pedeaqui:' . sha1($database);
        if ((int) one($db,'SELECT GET_LOCK(?,8) AS ok',$lock)['ok'] !== 1) stop(409,'Sistema ocupado. Tente novamente.');
    }
    try {
        $db->beginTransaction();
        $result = $handler();
        $db->commit();
        return $result;
    } catch (Throwable $failure) {
        if ($db->inTransaction()) $db->rollBack();
        throw $failure;
    } finally {
        if ($lock !== null) stmt($db,'SELECT RELEASE_LOCK(?)',$lock);
    }
}
function decodedRows(array $result, string $field): array {
    foreach ($result as &$row) $row[$field] = json_decode($row[$field], true, 512, JSON_THROW_ON_ERROR);
    return $result;
}
function settings(PDO $db): array {
    $result = one($db,'SELECT name,logo,service,methods,prep_minutes,delivery_config FROM settings WHERE id=1');
    if (!$result) stop(503,'Importe os scripts da pasta banco.');
    $result['methods'] = json_decode($result['methods'],true,512,JSON_THROW_ON_ERROR);
    $result['delivery_config'] = array_replace(
        ['whatsapp'=>'','fee'=>0,'minimum'=>0,'open'=>false,'hours'=>''],
        json_decode($result['delivery_config'] ?? 'null',true,512,JSON_THROW_ON_ERROR) ?? []
    );
    return $result;
}
function products(PDO $db, bool $public): array {
    $sql = 'SELECT p.*,c.name AS category_name FROM products p JOIN categories c ON c.id=p.category'
        . ($public ? ' WHERE p.active=1 AND c.active=1' : '') . ' ORDER BY c.position,c.id,p.position,p.id';
    return decodedRows(rows($db,$sql),'extras');
}
function menu(PDO $db): array {
    return ['settings'=>settings($db), 'categories'=>rows($db,'SELECT * FROM categories WHERE active=1 ORDER BY position,id'),
        'products'=>products($db,true)];
}
