<?php
/**
 * API sederhana untuk menyimpan dan membagikan dokumen KMK SBM antar seluruh pegawai.
 * Tidak membutuhkan database MySQL; data disimpan sebagai file JSON & PDF di folder uploads/.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');

$uploadDir = __DIR__ . DIRECTORY_SEPARATOR . 'uploads';
if (!is_dir($uploadDir)) {
    if (!@mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Gagal membuat folder uploads di server.']);
        exit;
    }
}

// Lindungi folder uploads agar tidak bisa mengeksekusi skrip PHP (aman untuk Apache/PHP-FPM/LiteSpeed)
$htaccess = $uploadDir . DIRECTORY_SEPARATOR . '.htaccess';
$htaccessRules = <<<'HTACCESS'
Options -Indexes
<FilesMatch "\.(php|phtml|php3|php4|php5|php7|php8|phar|cgi|pl|py|sh)$">
  <IfModule mod_authz_core.c>
    Require all denied
  </IfModule>
  <IfModule !mod_authz_core.c>
    Order allow,deny
    Deny from all
  </IfModule>
</FilesMatch>
<IfModule mod_php.c>
  php_flag engine off
</IfModule>
<IfModule mod_php7.c>
  php_flag engine off
</IfModule>
HTACCESS;
if (!file_exists($htaccess) || strpos((string) @file_get_contents($htaccess), 'php_flag engine off') === 0) {
    @file_put_contents($htaccess, $htaccessRules . "\n");
}

function jsonOut(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function cleanId(string $raw): string {
    return preg_replace('/[^a-zA-Z0-9_-]/', '', $raw) ?: '';
}

$action = $_GET['action'] ?? '';

if ($action === 'list' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $docs = [];
    $files = glob($uploadDir . DIRECTORY_SEPARATOR . '*.json') ?: [];
    foreach ($files as $file) {
        $raw = @file_get_contents($file);
        if ($raw === false) {
            continue;
        }
        $decoded = json_decode($raw, true);
        if (!is_array($decoded) || empty($decoded['id']) || empty($decoded['data'])) {
            continue;
        }
        $id = cleanId((string) $decoded['id']);
        if ($id === '') {
            continue;
        }
        $pdfPath = $uploadDir . DIRECTORY_SEPARATOR . $id . '.pdf';
        $decoded['isDefault'] = false;
        if (file_exists($pdfPath)) {
            $decoded['pdfUrl'] = 'uploads/' . $id . '.pdf';
        }
        $docs[] = $decoded;
    }
    jsonOut(200, ['ok' => true, 'docs' => $docs]);
}

if ($action === 'upload' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (empty($_FILES) && empty($_POST) && !empty($_SERVER['CONTENT_LENGTH'])) {
        jsonOut(413, [
            'ok' => false,
            'error' => 'Ukuran file PDF melebihi batas post_max_size di server PHP. Hubungi Tim IT untuk menaikkannya.'
        ]);
    }
    if (empty($_FILES['pdf']) || $_FILES['pdf']['error'] !== UPLOAD_ERR_OK) {
        $errCode = $_FILES['pdf']['error'] ?? -1;
        if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
            jsonOut(413, [
                'ok' => false,
                'error' => 'Ukuran file PDF melebihi batas upload_max_filesize di server PHP. Hubungi Tim IT untuk menaikkannya.'
            ]);
        }
        jsonOut(400, ['ok' => false, 'error' => 'File PDF tidak diterima oleh server.']);
    }
    $docJson = $_POST['doc'] ?? '';
    $doc = json_decode($docJson, true);
    if (!is_array($doc) || empty($doc['data']) || empty($doc['label'])) {
        jsonOut(400, ['ok' => false, 'error' => 'Metadata dokumen KMK tidak valid.']);
    }

    $tmpPath = $_FILES['pdf']['tmp_name'];
    $fh = @fopen($tmpPath, 'rb');
    $magic = $fh ? fread($fh, 5) : '';
    if ($fh) {
        fclose($fh);
    }
    if ($magic !== '%PDF-') {
        jsonOut(400, ['ok' => false, 'error' => 'Berkas ditolak server: bukan file PDF yang valid.']);
    }

    $id = cleanId((string) ($doc['id'] ?? ('kmk-' . time())));
    if ($id === '') {
        $id = 'kmk-' . time();
    }

    // Jika ada dokumen non-default dengan label dan fileName sama, timpa ID lama agar tidak duplikat
    $existingFiles = glob($uploadDir . DIRECTORY_SEPARATOR . '*.json') ?: [];
    foreach ($existingFiles as $ef) {
        $eraw = @file_get_contents($ef);
        $ed = $eraw ? json_decode($eraw, true) : null;
        if (
            is_array($ed) &&
            ($ed['label'] ?? '') === ($doc['label'] ?? '') &&
            ($ed['fileName'] ?? '') === ($doc['fileName'] ?? '') &&
            !empty($ed['id'])
        ) {
            $id = cleanId((string) $ed['id']) ?: $id;
            break;
        }
    }

    $pdfDest = $uploadDir . DIRECTORY_SEPARATOR . $id . '.pdf';
    $jsonDest = $uploadDir . DIRECTORY_SEPARATOR . $id . '.json';

    if (!@move_uploaded_file($tmpPath, $pdfDest)) {
        jsonOut(500, ['ok' => false, 'error' => 'Gagal menyimpan file PDF ke folder uploads.']);
    }

    $doc['id'] = $id;
    $doc['isDefault'] = false;
    $doc['pdfUrl'] = 'uploads/' . $id . '.pdf';
    unset($doc['pdfBlob']);

    $encoded = json_encode($doc, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($encoded === false || @file_put_contents($jsonDest, $encoded) === false) {
        jsonOut(500, ['ok' => false, 'error' => 'Gagal menyimpan data ekstraksi KMK di server.']);
    }

    jsonOut(200, ['ok' => true, 'doc' => $doc]);
}

if ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input') ?: '', true);
    $rawId = is_array($input) ? ($input['id'] ?? '') : ($_POST['id'] ?? '');
    $id = cleanId((string) $rawId);
    if ($id === '') {
        jsonOut(400, ['ok' => false, 'error' => 'ID dokumen tidak valid.']);
    }

    $pdfPath = $uploadDir . DIRECTORY_SEPARATOR . $id . '.pdf';
    $jsonPath = $uploadDir . DIRECTORY_SEPARATOR . $id . '.json';
    if (file_exists($pdfPath)) {
        @unlink($pdfPath);
    }
    if (file_exists($jsonPath)) {
        @unlink($jsonPath);
    }

    jsonOut(200, ['ok' => true]);
}

jsonOut(400, ['ok' => false, 'error' => 'Aksi API tidak dikenali.']);
