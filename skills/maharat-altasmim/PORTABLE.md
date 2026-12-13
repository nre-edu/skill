# مهارة التصميم (maharat-altasmim): استخدامها مع أي نموذج

هذا المجلد مهارة كاملة لا ترتبط بنموذج بعينه. ما يحدد طريقة الاستخدام هو قدرة البيئة على تشغيل أوامر الطرفية، لا اسم النموذج.

| البيئة | ما يعمل | الطريقة |
| --- | --- | --- |
| وكيل برمجة يملك طرفية: Claude Code، Codex CLI، OpenCode، Gemini CLI، Cursor، GitHub Copilot، Windsurf، Aider | كل شيء: السمات، `scaffold --lang ar`، المدقق بطبقتيه | § 1 |
| نموذج محادثة بلا طرفية: ChatGPT (GPT مخصص)، Gemini (Gem)، مشروع في Claude | التصميم والقواعد والفحص اليدوي؛ لا مدقق آلي | § 2 |

المتطلبات للبيئة الأولى: Node.js 18 أو أحدث. طبقة العرض (لقطات الشاشة وقياس القيم الفعلية) تحتاج أيضاً `puppeteer-core` ومتصفح Chrome أو Chromium؛ دونهما تعمل الطبقة الساكنة وحدها وتقول ذلك صراحة.

## 1. وكلاء البرمجة

ضع المجلد `maharat-altasmim` كاملاً (بمجلداته `references` و`scripts` و`portable`) في مسار المهارات الذي تقرؤه الأداة:

| الأداة | المسار | الاستدعاء |
| --- | --- | --- |
| Claude Code | `~/.claude/skills/maharat-altasmim` (أو `.claude/skills/maharat-altasmim` داخل المشروع) | `/maharat-altasmim <الطلب>` |
| Codex CLI | `~/.agents/skills/maharat-altasmim` | `$maharat-altasmim <الطلب>` |
| OpenCode | `~/.config/opencode/skills/maharat-altasmim` | `/maharat-altasmim <الطلب>` |
| أدوات تقرأ ملف قواعد فقط (Gemini CLI، Cursor، Copilot، Windsurf، Aider) | أي مكان، مثلاً `tools/maharat-altasmim` داخل المشروع | أضف المقطع أدناه إلى ملف القواعد |

ملف القواعد بحسب الأداة: **AGENTS.md** (يقرؤه أغلبها)، أو **GEMINI.md** لـ Gemini CLI، أو `.cursor/rules/` لـ Cursor، أو **.github/copilot-instructions.md** لـ Copilot. تحقّق من توثيق أداتك إن تغيّر الاسم.

```markdown
## Design work
When asked to build or design a page, site or UI (or when "مهارة التصميم" or "Hallmark" is named), follow
`tools/maharat-altasmim/SKILL.md` exactly, reading the files it names from `tools/maharat-altasmim/references/`.
Run its scripts with `node tools/maharat-altasmim/scripts/<script>.mjs`. Arabic content: also
`tools/maharat-altasmim/references/arabic-rtl.md`, and scaffold with `--lang ar` or `--lang bilingual`.
```

### أوامر أساسية

```bash
# أساس صفحة عربية على سمة من الكتالوج (يكتب tokens.css و base.css بجوار ملف الأنماط)
node <skill>/scripts/theme.mjs scaffold <slug> --lang ar          # العربية تقود
node <skill>/scripts/theme.mjs scaffold <slug> --lang bilingual   # الإنجليزية تقود ومعها أقسام عربية

# الفحص: الطبقة الساكنة، ثم مع العرض الفعلي
node <skill>/scripts/sloplint.mjs index.html page.css --genre editorial
node <skill>/scripts/sloplint.mjs index.html page.css --genre editorial --render

# إن لم يُعثر على puppeteer-core أو Chrome تلقائياً
export HALLMARK_PUPPETEER=/path/to/node_modules/puppeteer-core
export CHROME_PATH=/path/to/chrome
```

**تنبيه أمني:** `scripts/install-hook.mjs` يضيف خطّاف PostToolUse إلى إعدادات Claude Code ليفحص الملفات عند كتابتها؛ هو استشاري ولا يمنع شيئاً، ويُزال بـ `--remove`. و`scripts/imagegen.mjs` هو الوحيد الذي يتصل بالإنترنت، ولا يعمل إلا عند ضبط `TOGETHER_API_KEY`.

## 2. نماذج المحادثة دون طرفية

1. **التعليمات:** الصق محتوى `portable/maharat-altasmim-prompt.md` في خانة التعليمات (Instructions في GPT المخصص، أو تعليمات Gem، أو تعليمات المشروع). طوله نحو 6,600 حرف، أقل من حد GPT البالغ 8,000.
2. **ملفات المعرفة** (ارفعها كملفات مرفقة):
   - `references/arabic-rtl.md`: قواعد العربية كاملة.
   - `references/manual-check.md`: قائمة الفحص اليدوي التي تحل محل المدقق.
   - `references/gates.md`: نص كل بوابة.
   - `references/themes/index.json` وملفات السمات التي تريدها (`references/themes/<slug>.md`) إن أردت سمات الكتالوج بدل التصميم الحر.
3. **الاستخدام:** اطلب الصفحة كما تطلبها عادة. سيسأل النموذج مرة واحدة، ثم يسلّم ملف HTML واحداً مستقلاً وقائمة الفحص. افتح الملف في المتصفح وتحقق بنفسك مما لا يُرى إلا بالعرض: التباين، والطيّة عند 1280×800 و375، والتفاف الأزرار، وتحميل الخطوط العربية.

**الحد الصريح لهذا المسار:** النموذج يفحص قراءةً لا قياساً. ما تلتقطه طبقة العرض في المدقق (عدد الكلمات المرئية في الشاشة، ارتفاع السطر المحسوب، التباين، التداخل) يبقى عليك. إن أمكنك لاحقاً تشغيل Node على جهازك، مرّر الملف الناتج على المدقق بالأمر في § 1.

## 3. ما الذي تغيّر عن الأصل

انظر `CHANGES-AR.md` في جذر هذا المجلد: الأخطاء التي وُجدت في المدقق الأصلي مع العربية، وما أُصلح، ونتائج الاختبار.
