<?php
$id = $_GET['id'] ?? '';
$routeOverride = is_string($id) ? '/kitchen/'.$id : '/kitchen';
require __DIR__.'/gateway.php';
