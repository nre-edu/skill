<?php
/**
 * webpush.php: Web Push for PHP 8.1+ with no Composer: VAPID (RFC 8292) + aes128gcm (RFC 8291 / RFC 8188).
 * Needs only the openssl and curl extensions. Tested against RFC 8291 Appendix A, decrypted
 * independently with the http_ece Node library, and its JWT verified with Node's crypto.
 *
 * Usage:
 *   $keys = wp_generate_vapid_keys();                 // once; store privateKey in the DB, never print it
 *   $r = wp_send($subscription, ['title' => '…', 'body' => '…', 'url' => '/notifications.php'],
 *                $publicKey, $privateKey, 'mailto:admin@example.com');
 *   // $r = ['status' => 201, 'ok' => true, 'expired' => false, 'retry_after' => null, 'error' => null]
 *   // $subscription = ['endpoint' => '…', 'keys' => ['p256dh' => '…', 'auth' => '…']] (PushSubscription.toJSON())
 */

declare(strict_types=1);

function wp_b64url_encode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function wp_b64url_decode(string $data): string
{
    $rem = strlen($data) % 4;
    if ($rem > 0) {
        $data .= str_repeat('=', 4 - $rem);
    }
    $out = base64_decode(strtr($data, '-_', '+/'), true);
    if ($out === false) {
        throw new InvalidArgumentException('invalid base64url');
    }
    return $out;
}

/** @return array{publicKey:string, privateKey:string} Base64URL: 65-byte uncompressed point, 32-byte scalar. */
function wp_generate_vapid_keys(): array
{
    $res = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1']);
    if ($res === false) {
        throw new RuntimeException('openssl_pkey_new failed: ' . openssl_error_string());
    }
    $d = openssl_pkey_get_details($res)['ec'];
    $x = str_pad($d['x'], 32, "\x00", STR_PAD_LEFT);
    $y = str_pad($d['y'], 32, "\x00", STR_PAD_LEFT);
    $priv = str_pad($d['d'], 32, "\x00", STR_PAD_LEFT);
    return ['publicKey' => wp_b64url_encode("\x04" . $x . $y), 'privateKey' => wp_b64url_encode($priv)];
}

/** PEM for a raw 65-byte P-256 public point (SubjectPublicKeyInfo). */
function wp_public_pem(string $point): string
{
    if (strlen($point) !== 65 || $point[0] !== "\x04") {
        throw new InvalidArgumentException('expected a 65-byte uncompressed P-256 point');
    }
    $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $point;
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}

/** PEM for a raw 32-byte P-256 private scalar and its public point (SEC 1 ECPrivateKey). */
function wp_private_pem(string $d, string $point): string
{
    if (strlen($d) !== 32) {
        throw new InvalidArgumentException('expected a 32-byte P-256 private key');
    }
    $der = hex2bin('30770201010420') . $d . hex2bin('a00a06082a8648ce3d030107a144034200') . $point;
    return "-----BEGIN EC PRIVATE KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END EC PRIVATE KEY-----\n";
}

/** openssl_sign returns DER (SEQUENCE of two INTEGERs); JWS ES256 wants r||s, 32 bytes each. */
function wp_der_to_raw(string $der): string
{
    $pos = 2;
    if (ord($der[1]) & 0x80) {
        $pos += ord($der[1]) & 0x7f; // long-form length (not used by P-256, kept for safety)
    }
    $out = '';
    for ($i = 0; $i < 2; $i++) {
        if ($der[$pos] !== "\x02") {
            throw new RuntimeException('bad DER signature');
        }
        $len = ord($der[$pos + 1]);
        $int = substr($der, $pos + 2, $len);
        $out .= str_pad(ltrim($int, "\x00"), 32, "\x00", STR_PAD_LEFT);
        $pos += 2 + $len;
    }
    return $out;
}

/** VAPID JWT (ES256). $exp at most 24 hours ahead (RFC 8292 § 2); 12 hours by default. */
function wp_vapid_jwt(string $endpoint, string $subject, string $publicKey, string $privateKey, ?int $exp = null): string
{
    $p = parse_url($endpoint);
    if (!isset($p['scheme'], $p['host'])) {
        throw new InvalidArgumentException('bad endpoint');
    }
    $aud = $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '');
    $header = wp_b64url_encode('{"typ":"JWT","alg":"ES256"}');
    $claims = wp_b64url_encode(json_encode(['aud' => $aud, 'exp' => $exp ?? time() + 12 * 3600, 'sub' => $subject], JSON_UNESCAPED_SLASHES));
    $input = $header . '.' . $claims;
    $key = openssl_pkey_get_private(wp_private_pem(wp_b64url_decode($privateKey), wp_b64url_decode($publicKey)));
    if ($key === false || !openssl_sign($input, $sig, $key, OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('VAPID signing failed: ' . openssl_error_string());
    }
    return $input . '.' . wp_b64url_encode(wp_der_to_raw($sig));
}

/**
 * RFC 8291 aes128gcm body. $asPrivate/$asPublic/$salt are for test vectors only; leave them null.
 * One record: the padded plaintext must fit 4096 - 16 (tag) - 1 (delimiter) bytes; push services reject more.
 */
function wp_encrypt(string $plaintext, string $uaPublicB64, string $authB64, ?string $asPrivate = null, ?string $asPublic = null, ?string $salt = null): string
{
    $uaPublic = wp_b64url_decode($uaPublicB64);
    $auth = wp_b64url_decode($authB64);
    if (strlen($auth) !== 16) {
        throw new InvalidArgumentException('auth secret must be 16 bytes');
    }
    if ($asPrivate === null) {
        $local = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1']);
        $e = openssl_pkey_get_details($local)['ec'];
        $asPublic = "\x04" . str_pad($e['x'], 32, "\x00", STR_PAD_LEFT) . str_pad($e['y'], 32, "\x00", STR_PAD_LEFT);
    } else {
        $local = openssl_pkey_get_private(wp_private_pem($asPrivate, $asPublic));
    }
    $salt ??= random_bytes(16);
    $ecdh = openssl_pkey_derive(openssl_pkey_get_public(wp_public_pem($uaPublic)), $local, 32);
    if ($ecdh === false) {
        throw new RuntimeException('ECDH failed: ' . openssl_error_string());
    }
    $ikm = hash_hkdf('sha256', $ecdh, 32, "WebPush: info\x00" . $uaPublic . $asPublic, $auth);
    $cek = hash_hkdf('sha256', $ikm, 16, "Content-Encoding: aes128gcm\x00", $salt);
    $nonce = hash_hkdf('sha256', $ikm, 12, "Content-Encoding: nonce\x00", $salt);
    $record = $plaintext . "\x02"; // last-record delimiter, no padding
    if (strlen($record) + 16 > 4096) {
        throw new LengthException('payload too large for one 4096-byte record');
    }
    $cipher = openssl_encrypt($record, 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag);
    return $salt . pack('N', 4096) . chr(65) . $asPublic . $cipher . $tag;
}

/**
 * Send one notification. 404 and 410 mean the subscription is gone: delete it.
 * 429 and 5xx are transient: keep it and retry later (retry_after in seconds when the service gave one).
 * 400, 403 and 413 are our fault (bad JWT, mismatched VAPID key, too large): keep the subscription and log.
 */
function wp_send(array $subscription, array $payload, string $publicKey, string $privateKey, string $subject, int $ttl = 86400, string $urgency = 'normal'): array
{
    $endpoint = (string)($subscription['endpoint'] ?? '');
    if (!preg_match('#^https://#', $endpoint)) {
        return ['status' => 0, 'ok' => false, 'expired' => false, 'retry_after' => null, 'error' => 'endpoint is not https'];
    }
    $body = wp_encrypt(json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $subscription['keys']['p256dh'], $subscription['keys']['auth']);
    $jwt = wp_vapid_jwt($endpoint, $subject, $publicKey, $privateKey);
    $headers = [];
    $ch = curl_init($endpoint);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_HTTPHEADER => [
            'TTL: ' . $ttl,
            'Urgency: ' . $urgency,
            'Content-Type: application/octet-stream',
            'Content-Encoding: aes128gcm',
            'Authorization: vapid t=' . $jwt . ', k=' . $publicKey,
        ],
        CURLOPT_HEADERFUNCTION => function ($c, $line) use (&$headers) {
            $kv = explode(':', $line, 2);
            if (count($kv) === 2) {
                $headers[strtolower(trim($kv[0]))] = trim($kv[1]);
            }
            return strlen($line);
        },
    ]);
    $resp = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $err = $resp === false ? curl_error($ch) : null;
    curl_close($ch);
    $ok = $status >= 200 && $status < 300;
    return [
        'status' => $status,
        'ok' => $ok,
        'expired' => $status === 404 || $status === 410,
        'retry_after' => isset($headers['retry-after']) && ctype_digit($headers['retry-after']) ? (int)$headers['retry-after'] : null,
        'error' => $ok ? null : ($err ?? mb_substr((string)$resp, 0, 300)),
    ];
}
