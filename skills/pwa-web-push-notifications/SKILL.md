---
name: pwa-web-push-notifications
description: "Turns an Arabic RTL PHP 8.1+ and MySQL web app on shared hosting (such as Hostinger, no SSH, Composer or Cron) into an installable PWA with real Web Push on Android and iPhone or iPad (iOS 16.4+): manifest, icons, install hints, a safe sw.js, a tested pure-PHP VAPID and aes128gcm sender, batched admin sending, expired-subscription cleanup and a two-tab notification log. Use for: تطبيق ويب قابل للتثبيت، PWA، إشعارات الجوال، Web Push، إشعارات الآيفون، service worker."
---

# مهارة تطبيق الويب القابل للتثبيت وإشعارات الجوال (PWA + Web Push)

> تحوّل أي مشروع PHP عربي إلى **تطبيق ويب قابل للتثبيت على الشاشة الرئيسية (أندرويد وآيفون وآيباد)** مع **إشعارات جوال حقيقية (`Web Push`)** تصل والتطبيق مغلق، على استضافة مشتركة **بلا SSH ولا Composer ولا Cron**.

**ملفات المهارة (انسخها كما هي، لا تعِد كتابتها):**

| الملف | الدور | حالته |
| --- | --- | --- |
| `scripts/webpush.php` | توليد مفاتيح VAPID، توقيع ES256، تشفير `aes128gcm`، الإرسال وتصنيف الاستجابة | مُختبَر: يطابق متجه الاختبار في RFC 8291 بايتاً ببايت، وفكّت مكتبة مستقلة (`http_ece`) 300 رسالة منه وتحققت من 300 توقيع |
| `assets/sw.js` | Service Worker: الكاش الآمن، الإشعار، فتح الرابط | مُختبَر في Chrome: لا يخزّن HTML، الشبكة أولاً للأصول، إشعار RTL، ويفتح روابط الموقع نفسه فقط |
| `scripts/selftest.php` | فحص الخادم من المتصفح (بلا SSH) | ارفعه، افتحه مرة عبر HTTPS، ثم **احذفه** |

---

## 0. تحويل المشروع إلى تطبيق قابل للتثبيت (PWA)

### أ) `manifest.webmanifest` (في جذر المشروع)
```json
{
  "id": "/",
  "name": "اسم التطبيق الكامل بالعربية",
  "short_name": "الاسم المختصر",
  "description": "وصف مختصر للتطبيق",
  "start_url": "/index.php",
  "scope": "/",
  "display": "standalone",
  "dir": "rtl",
  "lang": "ar",
  "background_color": "#EDEADE",
  "theme_color": "#072C2C",
  "icons": [
    { "src": "/assets/img/logo-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/assets/img/logo-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/assets/img/logo-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```
- **كل أيقونة بمقاسها الحقيقي:** لا تُعلن صورة واحدة بمقاسين؛ المتصفح يقارن المقاس المعلن بالفعلي، وأدوات Chrome للمطورين تنبّه على عدم التطابق، والأيقونة تظهر مشوشة.
- **الأيقونة `maskable`:** الشعار داخل الدائرة الوسطى (نحو 80% من العرض) على خلفية ممتدة للحواف، لأن أندرويد يقصّها بأشكال مختلفة.
- **الآيفون:** `apple-touch-icon` بمقاس 180×180 بلا شفافية.

### ب) وسوم `<head>` الإلزامية
```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#072C2C">
<link rel="icon" type="image/png" href="/assets/img/logo-192.png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon-180.png">
<link rel="manifest" href="/manifest.webmanifest">
```

### ج) تجربة التطبيق المثبّت (`standalone`)
- **الحافة السفلية للآيفون:**
  ```css
  .mobile-bottom-nav {
    height: calc(62px + env(safe-area-inset-bottom, 0px));
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }
  ```
- **تلميح التثبيت لأجهزة Apple فقط:** شريط صغير عند فتح الموقع من Safari على آيفون أو آيباد خارج وضع `standalone`: «اضغط زر المشاركة ثم اختر إضافة إلى الشاشة الرئيسية»، مع زر إغلاق يُحفظ في `localStorage`. الكشف في § 5 (أ).
- **المزامنة عند العودة + زر تحديث سريع (`↻`):** التطبيق المثبّت بلا زر تحديث، فأضف زراً في الهيدر، ومستمع `visibilitychange` يعيد تحميل الصفحات القرائية عند العودة بعد مرور دقيقة، دون مقاطعة شاشات الإدارة أو نموذج يُكتب فيه.
- **تسجيل `sw.js`** في `assets/js/app.js`:
  ```javascript
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
    });
  }
  ```

---

## 1. المتطلبات والقيود الأمنية (إلزامي)

- **البيئة:** PHP 8.1+ مع `openssl` و`curl` و`mbstring` و`pdo_mysql`، وقاعدة MySQL أو MariaDB بترميز `utf8mb4_unicode_ci`. تحقق منها بـ `scripts/selftest.php`.
- **HTTPS إلزامي:** المتصفحات ترفض `Service Worker` و`PushManager` دونه (عدا `localhost` أثناء التطوير).
- **المفتاح الخاص لـ VAPID:** يُخزَّن في جدول `settings` فقط، **ولا يُعرض ولا يُطبع ولا يُرسل للمتصفح أبداً**؛ المفتاح العام وحده يصل للواجهة. إن كان في المشروع شاشة تعرض كل مفاتيح `settings` أو تحرّرها، فاستثنِ `vapid_private_key` منها صراحة. تغيير المفاتيح بعد التشغيل يُبطل كل الاشتراكات القائمة.
- **خصوصية شاشة القفل:** نص الإشعار يظهر على شاشة القفل؛ اعرض للأدمن تحذيراً صريحاً يمنع أرقام الهوية وكلمات المرور والبيانات الحساسة.
- **الأمان العام:** كل SQL عبر `PDO prepare` مع ربط القيم، وكل `POST` محمي بـ `CSRF`، وكل مخرج مهرَّب بدالة `e()`.
- **منع التكرار والانقطاع:**
  - **60 ثانية على الأقل بين بدء مهمتَي إرسال** (`last_push_sent_ts`). الدفعات داخل المهمة الواحدة لا تخضع لهذه المهلة.
  - **دفعات من 50 اشتراكاً لكل طلب**، مع زر «متابعة الإرسال» وشريط تقدم، لتجنب انتهاء مهلة الاستضافة المشتركة.
- **التعامل مع رد خدمة الإشعارات** (تعيده `wp_send()` جاهزاً):

  | الرمز | المعنى | الإجراء |
  | --- | --- | --- |
  | 201 / 2xx | قُبل الإشعار | سجّل `sent` |
  | 404 / 410 | الاشتراك انتهى | **احذفه** وسجّل `expired` |
  | 429 / 5xx | ضغط مؤقت | أبقِه، وأعد المحاولة بعد `retry_after` ثانية إن وُجدت |
  | 400 / 403 / 413 | خطأ من جهتنا (توقيع، مفتاح لا يطابق الاشتراك، حجم) | **أبقِه**، وسجّل `failed` مع نص الخطأ |

  حذف الاشتراك على 403 خطأ شائع: يحدث عند تغيير مفاتيح VAPID، فيمحو كل الأجهزة بدل إصلاح المفتاح.
- **حجم الحمولة:** سجل واحد أقصاه 4096 بايتاً بعد التشفير؛ `wp_encrypt()` يرفض ما يتجاوزه. أكبر حمولة تسمح بها أعمدة الجداول أدناه (عنوان 180 حرفاً عربياً ونص 500 ورابط 500) نحو 1.9 كيلوبايت.

---

## 2. نموذج قاعدة البيانات (SQL)

*(أضف بادئة لمشروعك مثل `portal_`. مُختبَر على MariaDB 10.11.)*

```sql
CREATE TABLE IF NOT EXISTS `portal_push_subscriptions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `endpoint` TEXT NOT NULL,
  `endpoint_hash` CHAR(64) NOT NULL,
  `p256dh` VARCHAR(255) NOT NULL,
  `auth` VARCHAR(255) NOT NULL,
  `user_agent` VARCHAR(255) NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_push_ep_hash` (`endpoint_hash`),
  KEY `idx_push_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `portal_push_log` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NULL DEFAULT NULL,
  `title` VARCHAR(180) NOT NULL,
  `body` VARCHAR(500) NOT NULL,
  `url` VARCHAR(500) NULL DEFAULT NULL,
  `status` ENUM('sent', 'failed', 'expired') NOT NULL DEFAULT 'sent',
  `error` TEXT NULL DEFAULT NULL,
  `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_push_log_sent` (`sent_at`),
  KEY `idx_push_log_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `portal_notifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `type` VARCHAR(40) NOT NULL DEFAULT 'push',
  `announcement_id` INT UNSIGNED NULL DEFAULT NULL,
  `message` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `seen_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notif_user` (`user_id`, `seen_at`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**حفظ الاشتراك أو تحديثه** (`endpoint_hash = hash('sha256', $endpoint)`): يحدّث المفاتيح مع المستخدم، لأن المتصفح قد يجدد مفاتيح الاشتراك على نفس الرابط.
```sql
INSERT INTO portal_push_subscriptions (user_id, endpoint, endpoint_hash, p256dh, auth, user_agent, last_seen_at)
VALUES (:uid, :ep, :hash, :p256dh, :auth, :ua, NOW())
ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), p256dh = VALUES(p256dh), auth = VALUES(auth),
  user_agent = VALUES(user_agent), last_seen_at = NOW();
```
`VALUES()` تعمل على MariaDB دون تحذير، وعلى MySQL 8.0.20+ تعمل مع تحذير إهمال؛ البديل هناك: `... VALUES (...) AS new ON DUPLICATE KEY UPDATE user_id = new.user_id, ...`.

**مفاتيح جدول `settings`:**
- `vapid_public_key`: المفتاح العام (Base64URL، نقطة غير مضغوطة 65 بايتاً).
- `vapid_private_key`: المفتاح الخاص (Base64URL، 32 بايتاً، سري).
- `admin_email`: لـ `subject` بصيغة `mailto:admin@example.com` (تشترطه Apple).
- `last_push_sent_ts`: لفرض مهلة الـ 60 ثانية.

---

## 3. مفاتيح VAPID والإرسال (PHP نقي، بلا Composer)

انسخ `scripts/webpush.php` إلى المشروع (مثلاً `includes/webpush.php`) ولا تعِد كتابة التشفير: هذا الجزء لا يُكشف خطؤه إلا بإشعار لا يصل، دون رسالة خطأ مفيدة. إن وُجدت مكتبة `minishlink/web-push` في `vendor/` فيمكن استخدامها بدلاً منه.

```php
require_once __DIR__ . '/includes/webpush.php';

// مرة واحدة، من شاشة إعدادات الأدمن، إن لم تكن المفاتيح موجودة:
$k = wp_generate_vapid_keys();   // احفظ $k['publicKey'] و$k['privateKey'] في settings، ولا تطبع الخاص

// لكل اشتراك في الدفعة:
$r = wp_send(
    ['endpoint' => $row['endpoint'], 'keys' => ['p256dh' => $row['p256dh'], 'auth' => $row['auth']]],
    ['title' => $title, 'body' => $body, 'url' => $url],
    $vapidPublic, $vapidPrivate, 'mailto:' . $adminEmail
);
if ($r['expired'])      { /* DELETE الاشتراك، وسجّل expired */ }
elseif ($r['ok'])       { /* سجّل sent */ }
else                    { /* سجّل failed مع $r['status'] و$r['error']؛ لا تحذف */ }
```

ما ينفّذه الملف (للمراجعة، لا لإعادة الكتابة): JWT بخوارزمية `ES256` بقيمة `aud` من أصل الرابط، وصلاحية 12 ساعة (الحد الأقصى في RFC 8292 هو 24 ساعة)، والتوقيع محوّل من DER إلى 64 بايتاً؛ ثم ECDH مع مفتاح مؤقت لكل رسالة، و`HKDF-SHA256` لاشتقاق المفتاح والـ nonce وفق RFC 8291، وتشفير `aes-128-gcm` بسجل واحد؛ والترويسات `TTL` و`Urgency` و`Content-Encoding: aes128gcm` و`Authorization: vapid t=…, k=…`.

دالة `generate_vapid_keys()` الواردة في النسخة السابقة من هذه المهارة صحيحة ومتوافقة (اختُبرت ضمن الـ 300 رسالة)؛ المفاتيح التي ولّدتها تعمل مع `webpush.php` دون تغيير.

---

## 4. ملف `sw.js` (Service Worker)

انسخ `assets/sw.js` إلى **جذر الموقع** (`/sw.js`)، ثم عدّل ثلاثة أشياء فقط: `EXCLUDED` (مسارات الأنظمة القائمة)، ومسارات الأيقونات، و`CACHE_NAME` (ارفعه عند كل تحديث لملفات CSS أو JS).

قواعده (كلها مُختبَرة في Chrome):
- مسارات الأنظمة القائمة تمر دون اعتراض في أول سطر من `fetch`.
- **لا تُخزَّن أي استجابة `text/html`**، حتى لو كانت تحت `/assets/`، حتى لا يرى مستخدم صفحة حساب غيره بعد تسجيل الخروج.
- `Network-First` لملفات `/assets/`، مع الرجوع إلى المخزَّن عند انقطاع الشبكة.
- الإشعار يُعرض بـ `dir: 'rtl'` و`lang: 'ar'`، ونص غير JSON يُعرض تحت عنوان افتراضي.
- **عند الضغط على الإشعار لا يُفتح إلا رابط من الموقع نفسه**؛ أي رابط خارجي يُستبدل بـ `/notifications.php`. هذا يمنع حساب أدمن مسروقاً من إرسال إشعار يفتح صفحة تصيّد.

---

## 5. شاشة المستخدم (`notifications.php`) وكود الواجهة

### أ) كشف أجهزة Apple (إلزامي لـ iOS 16.4+)
```javascript
var ua = navigator.userAgent || '';
// iPadOS 13+ يعرّف نفسه في Safari كجهاز Mac؛ اللمس المتعدد يكشفه
var isIos = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
var isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
if (isIos && !isStandalone) {
  // أخفِ زر التفعيل واعرض الخطوات: Safari ← زر المشاركة ← إضافة إلى الشاشة الرئيسية
}
```

### ب) التفعيل والمزامنة عند تبديل الحسابات على نفس الجهاز
- الاشتراك يُطلب **من ضغطة زر فقط** (`Notification.requestPermission()` ثم `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })`)، لا عند فتح الصفحة: Safari يرفض طلب الإذن الذي لا يأتي من تفاعل المستخدم، وChrome قد يعرض الطلب بصيغة مخفية للمواقع التي تطلبه فور الفتح.
- عند فتح `notifications.php`، إن أعاد `reg.pushManager.getSubscription()` اشتراكاً، **أرسله تلقائياً بـ `POST`** (مع رمز `CSRF`) ليُحفظ بالاستعلام في § 2. هذا يربط الجهاز بالحساب الحالي بعد تسجيل الدخول بحساب آخر.
- عند تسجيل الخروج: احذف سطر اشتراك هذا الجهاز من الخادم، حتى لا تصل إشعارات الحساب السابق للجهاز.

### ج) سجل الإشعارات بتبويبين
لأن إشعار الجوال يختفي عند مسحه:
1. كل إرسال من `admin/push.php` يحفظ سجلاً دائماً لكل مستهدف في `portal_notifications`.
2. `notifications.php` يعرضها في تبويبين:
   - **إشعارات جديدة (`?tab=new`):** `seen_at IS NULL`، مع «تم الاطلاع» و«تعليم الكل كمطّلع عليه».
   - **سجل الإشعارات (`?tab=history`):** `seen_at IS NOT NULL`.

---

## 6. شاشة الإرسال للأدمن (`admin/push.php`)

- **الجمهور:** الجميع / مجموعة / مستخدم واحد، مع عدد الأجهزة المفعّلة بجانب كل مستخدم (`أحمد (ahmed) — 1 جهاز مفعّل`).
- **الربط بالصلاحيات:** إن رُبط الإشعار بإعلان أو صفحة، يُصفّى المستهدفون عبر `can_view()`.
- **مديرو الوحدات (اختياري):** دور `unit_manager` بصلاحية `can_send_push`، ويُضاف اسم الوحدة قبل العنوان (`وحدة الجودة: ...`).
- **الدفعات:** قائمة الانتظار في `$_SESSION['push_job']`، 50 اشتراكاً لكل طلب، شريط تقدم وزر «متابعة الإرسال». جلسة PHP تُقفل أثناء الطلب، فلا تفتح مهمتين في تبويبين.
- **السجل:** آخر 50 إرسالاً (الوقت، المستلم، العنوان، الحالة: `تم الإرسال` / `منتهٍ (حُذف)` / `فشل`، والملاحظة).

---

## 7. قائمة التحقق والاختبار العملي

- [ ] `scripts/selftest.php` يعرض `READY` على الاستضافة، ثم **حُذف**.
- [ ] `manifest.webmanifest` فيه `"display": "standalone"` و`"dir": "rtl"` و`"lang": "ar"`، وأيقونات 192 و512 بمقاساتها الحقيقية وأيقونة `maskable`.
- [ ] المفتاح الخاص لا يظهر في أي HTML أو JavaScript أو شاشة إعدادات (ابحث عن قيمته في مصدر الصفحات).
- [ ] **أندرويد (Chrome):** التفعيل يعمل، والإشعار يصل والتطبيق مغلق.
- [ ] **آيفون وآيباد في Safari غير مثبّت:** زر التفعيل مخفي وتظهر خطوات التثبيت.
- [ ] **آيفون وآيباد مثبّت (iOS 16.4+):** التفعيل يعمل والإشعار يصل على شاشة القفل.
- [ ] إرسال لمجموعة يصل لأعضائها فقط، ولمستخدم واحد يصل له وحده.
- [ ] اشتراك منتهٍ (404/410) يُحذف، واشتراك أعاد 403 يبقى ويُسجَّل `failed`.
- [ ] الضغط على إشعار يفتح الصفحة الصحيحة داخل الموقع.
- [ ] كل إشعار يظهر في «إشعارات جديدة» وينتقل إلى «سجل الإشعارات» عند «تم الاطلاع».

---

## 8. أشهر المشكلات وحلولها

| المشكلة | السبب الحقيقي | الحل |
|---|---|---|
| السجل يقول «0 أجهزة» رغم التفعيل | الجهاز مربوط بحساب آخر على نفس المتصفح | المزامنة التلقائية في § 5 (ب) |
| زر التفعيل لا يظهر على الآيفون | الموقع مفتوح في Safari لا من أيقونة الشاشة الرئيسية | التثبيت أولاً (شرط Apple في iOS 16.4+) |
| زر التفعيل يظهر على الآيباد ولا يعمل | كشف الآيباد بـ `iPad` في نص المتصفح فقط | كود الكشف في § 5 (أ) |
| كل الإرسالات `failed` برمز 403 | مفاتيح VAPID تغيّرت بعد اشتراك الأجهزة، أو `subject` ليس `mailto:` أو `https:` | أعد المفاتيح القديمة، أو اطلب من المستخدمين إعادة التفعيل؛ لا تحذف الاشتراكات |
| التصميم أو JavaScript لا يتحدث | نسخة مخزنة قديمة | `?v=X` في روابط CSS/JS ورفع `CACHE_NAME` |
| السجل `تم الإرسال` والهاتف لم يرن | عدم الإزعاج أو توفير الطاقة أو كتم إشعارات التطبيق | إعدادات الإشعارات في نظام الهاتف |
