<?php
$token = $_GET['token'] ?? '';
$routeOverride = ($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && is_string($token)
    ? '/customer/orders/'.$token : '/customer/orders';
require __DIR__.'/gateway.php';
