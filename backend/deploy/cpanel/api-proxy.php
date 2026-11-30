<?php
// Fixed same-host upstream. No API keys or database credentials are stored in the web root.
declare(strict_types=1);
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
$method = $_SERVER['REQUEST_METHOD'] ?? '';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
function fail_request(int $status, string $message): never {
    http_response_code($status); header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['statusCode'=>$status,'code'=>'BACKEND_UNAVAILABLE','message'=>$message]); exit;
}
if (!in_array($method, ['GET','POST','PATCH','OPTIONS'], true)) fail_request(405, 'Method not allowed');
if (!is_string($path) || !preg_match('~^/api/v1/[a-zA-Z0-9/_-]+$~D', $path)) fail_request(400, 'Invalid API path');
$limit = $path === '/api/v1/admin/promotion' ? 2097152 : 32768;
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) fail_request(413, 'Request body exceeds the allowed size');
$body = file_get_contents('php://input', false, null, 0, $limit + 1);
if ($body === false || strlen($body) > $limit) fail_request(413, 'Request body exceeds the allowed size');
if (in_array($method, ['POST','PATCH'], true) && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) fail_request(415, 'Use application/json');
$headers = ['Accept: application/json','Content-Type: application/json',
    'X-Forwarded-For: '.($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1'),
    'X-Forwarded-Proto: '.((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http')];
$authorization = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
if ($authorization !== '') {
    if (!preg_match('/^Bearer [A-Za-z0-9_-]{43}$/D', $authorization)) fail_request(401, 'Invalid authorization');
    $headers[] = 'Authorization: '.$authorization;
}
$query = $_SERVER['QUERY_STRING'] ?? '';
$connection = curl_init('http://127.0.0.1:4000'.$path.($query !== '' ? '?'.$query : ''));
curl_setopt_array($connection, [CURLOPT_RETURNTRANSFER=>true,CURLOPT_CUSTOMREQUEST=>$method,
    CURLOPT_HTTPHEADER=>$headers,CURLOPT_CONNECTTIMEOUT=>3,CURLOPT_TIMEOUT=>15,CURLOPT_FOLLOWLOCATION=>false,
    CURLOPT_HEADERFUNCTION=>static function($handle, string $line): int {
        if (stripos($line, 'Retry-After:') === 0) header(trim($line)); return strlen($line);
    }]);
if (in_array($method, ['POST','PATCH'], true)) curl_setopt($connection, CURLOPT_POSTFIELDS, $body);
$response = curl_exec($connection);
$status = (int)curl_getinfo($connection, CURLINFO_HTTP_CODE);
$type = (string)curl_getinfo($connection, CURLINFO_CONTENT_TYPE);
curl_close($connection);
if ($response !== false && $status === 204) { http_response_code(204); exit; }
if ($response === false || $status < 100 || stripos($type, 'application/json') !== 0) fail_request(503, 'The service is temporarily unavailable. Please try again.');
http_response_code($status); header('Content-Type: application/json; charset=utf-8'); echo $response;
