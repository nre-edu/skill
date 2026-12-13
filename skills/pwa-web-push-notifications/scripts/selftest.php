<?php
/**
 * selftest.php: check that this server can send Web Push, from the browser (no SSH needed).
 * Upload beside webpush.php, open it once over HTTPS, read the result, then DELETE this file.
 * It uses only the public test vector of RFC 8291 Appendix A and a throwaway key pair:
 * it never reads your database or your real VAPID keys.
 */
declare(strict_types=1);
header('Content-Type: text/plain; charset=utf-8');
header('X-Robots-Tag: noindex');

$checks = [];
$checks['PHP 8.1 or later'] = version_compare(PHP_VERSION, '8.1.0', '>=') ? 'ok (' . PHP_VERSION . ')' : 'FAIL (' . PHP_VERSION . ')';
foreach (['openssl', 'curl', 'mbstring', 'pdo_mysql'] as $ext) {
    $checks["extension $ext"] = extension_loaded($ext) ? 'ok' : 'FAIL';
}
$checks['HTTPS'] = (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') ? 'ok' : 'FAIL (service workers and push need HTTPS)';
$checks['openssl_pkey_derive (ECDH)'] = function_exists('openssl_pkey_derive') ? 'ok' : 'FAIL';
$checks['hash_hkdf'] = function_exists('hash_hkdf') ? 'ok' : 'FAIL';

if (!in_array('FAIL', array_map(fn ($v) => substr($v, 0, 4), $checks), true)) {
    require __DIR__ . '/webpush.php';
    $d = 'wp_b64url_decode';
    try {
        $body = wp_encrypt($d('V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24'),
            'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg',
            $d('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'),
            $d('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8'),
            $d('DGv6ra1nlYgDCS1FRnbzlw'));
        $want = $d('DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8')
            . $d('8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ');
        $checks['aes128gcm vs RFC 8291 Appendix A'] = hash_equals($want, $body) ? 'ok' : 'FAIL (encryption differs from the standard)';
        $k = wp_generate_vapid_keys();
        $jwt = wp_vapid_jwt('https://fcm.googleapis.com/fcm/send/x', 'mailto:test@example.com', $k['publicKey'], $k['privateKey']);
        [$h, $c, $s] = explode('.', $jwt);
        $raw = wp_b64url_decode($s);
        $der = static function (string $i): string { $i = ltrim($i, "\x00"); if (ord($i[0]) & 0x80) { $i = "\x00" . $i; } return "\x02" . chr(strlen($i)) . $i; };
        $seq = $der(substr($raw, 0, 32)) . $der(substr($raw, 32));
        $ok = openssl_verify("$h.$c", "\x30" . chr(strlen($seq)) . $seq, wp_public_pem(wp_b64url_decode($k['publicKey'])), OPENSSL_ALGO_SHA256);
        $checks['VAPID ES256 sign and verify'] = $ok === 1 ? 'ok' : 'FAIL';
    } catch (Throwable $e) {
        $checks['crypto'] = 'FAIL (' . $e->getMessage() . ')';
    }
}

$fail = false;
foreach ($checks as $name => $v) {
    printf("%-36s %s\n", $name, $v);
    $fail = $fail || str_starts_with($v, 'FAIL');
}
echo "\n", $fail ? "NOT READY: fix the FAIL lines above.\n" : "READY: this server can send Web Push.\n", "Delete selftest.php now.\n";
