# Arabic and RTL

Loaded whenever Arabic is in the page: an Arabic page, or a bilingual Arabic/English one. The trigger is the language of the **content the visitor reads**, not the language of the prompt: an Arabic prompt for an English site does not load this file, and an English prompt for a Saudi audience that reads Arabic does. It keeps Hallmark's palette discipline, layout craft and anti-slop rigor and changes only what Latin-only rules get wrong. The Floor, the gates and the sweep bind exactly as in SKILL.md; this file adds gates 86 to 93 (§ 6) and says how a few Latin gates read on Arabic (§ 4).

## 1. The ask and the stamp

When Arabic is in play, the Ask-once message adds one line: which language leads, which numerals (Western `0 to 9` or Eastern Arabic `٠ to ٩`), which dates (Gregorian, Hijri, both). Skipped fields are inferred and stated like any other: **Arabic leads, Western numerals, Gregorian dates** for product, SaaS and tool pages; **Eastern numerals and Hijri beside Gregorian** only when the user, the brand or an existing site uses them. Never mix systems on one page.

The stamp carries the answers: `lang: ar|bilingual · numerals: western|eastern · calendar: gregorian|hijri|both`. `scaffold --lang` prints them as placeholders; sloplint reads `numerals:` (gate 92).

## 2. Document and bidi

- `<html lang="ar" dir="rtl">` on every page where Arabic leads (86). An English island inside it carries `lang="en" dir="ltr"`; an Arabic island in an English page carries `lang="ar" dir="rtl"`.
- Latin runs inside Arabic sentences (emails, URLs, file names, version strings, handles, phone numbers, code) go in `<bdi dir="ltr">` or `<span dir="ltr">` (91). Without isolation the bidi algorithm moves their punctuation: `info@site.com.` reads as `.info@site.com`.
- Logical properties throughout (90): `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `border-inline-start`, `text-align: start`, `float: inline-start`, `border-start-start-radius`. `left: 0; right: 0` together (a stretch) is direction-free and passes.
- Wherever a theme, layout or genre rule says left-aligned, read **start-aligned** (the right edge in RTL). "Never more centred heading groups than left-aligned ones" (F15) counts start-aligned groups.
- Mirror directional icons (arrows, chevrons, back and forward, step and progress indicators, a reply arrow): give them `class="icon-directional"`; the Arabic base flips them under `[dir="rtl"]`. Never mirror checkmarks, clocks, search lenses, play and media controls, logos, charts' time axes that the data defines, or a slider's numeric scale.
- A carousel, a stepper and a timeline run from the start edge: the first item at the right in RTL. `scroll-snap` and `overflow-x` scrollers work unchanged under `dir="rtl"`; JavaScript that reads `scrollLeft` must handle negative values in RTL.

## 3. Type

`node <skill-dir>/scripts/theme.mjs scaffold <slug> --lang ar` keeps the theme's palette, surfaces, radii, shadows, Range and motion, puts the Arabic pairing below in front of the theme's Latin faces in `--font-display` and `--font-body`, sets every `--tracking-*` to 0, and appends the Arabic base to `base.css`. `--lang bilingual` keeps the Latin face first (English reads in the theme's voice, Arabic glyphs fall through to the Arabic face) and leaves `--tracking-*` for Latin, because the base zeroes tracking on every `:lang(ar)` element. Change faces in `tokens.css`, never by re-declaring the tokens in the page's stylesheet.

**Scaffold mapping, by the theme's display class** (every face is on Google Fonts with the `arabic` subset, checked against its `METADATA.pb`):

| Display class | Arabic display (weight) | Why |
| --- | --- | --- |
| roman-serif | Noto Naskh Arabic (500) | Naskh is the book hand; variable 400 to 700 |
| high-contrast-serif | Amiri (700) | the classical high-contrast Naskh; 400 and 700 only |
| slab-serif | El Messiri (600) | sturdy, open counters |
| grotesk-sans | IBM Plex Sans Arabic (600) | neutral, strong tabular figures, a Latin partner |
| grotesk-heavy | Alexandria (800) | geometric mass to 900 |
| geometric-sans | Alexandria (600) | geometric construction |
| display-condensed | Changa (700) | narrow Kufi, 200 to 800 |
| display-heavy | Lalezar (400) | poster weight; one weight only, short heads only |
| rounded-sans | Baloo Bhaijaan 2 (700) | soft terminals |
| mono | IBM Plex Sans Arabic (600) | Arabic has no true monospace; keep IBM Plex Mono for code |
| pixel | Reem Kufi (600) | grid-built Kufi |
| blackletter | Aref Ruqaa (700) | the historic calligraphic register |

**Body, by genre:** editorial and modern-minimal IBM Plex Sans Arabic · atmospheric Readex Pro · playful Tajawal. On a custom run choose from the same verified set (also Cairo, Almarai, Vazirmatn, Noto Kufi Arabic, Markazi Text, Scheherazade New, Rubik) and state the pairing in the stamp. Two families at most (37); the Arabic and Latin faces of one stack count as one slot.

**Hard type rules** (the Arabic base enforces the first four on every `:lang(ar)` element):

- **No tracking** (87). Arabic is joined script; positive or negative `letter-spacing` breaks the joins or jams them. Emphasis comes from weight, size or colour.
- **No slant** (88). No `font-style: italic` or `oblique`; `<em>`, `<i>` and `<cite>` set weight 600 instead. Gates 38i and 38ii have nothing to test on Arabic: 88 replaces them.
- **No case transforms.** `text-transform` and small caps do nothing to Arabic; a rule that sets them on Arabic is a Latin template left in.
- **Open leading** (89): display heads 1.15 to 1.30, section heads 1.25 to 1.40, body 1.70 to 1.85 at 16 to 18px. The base sets 1.25, 1.35 and 1.8.
- **Kashida** (tatweel, `ـ`) is never used to justify or stretch a head. Prose is start-aligned, not justified; Arabic does not hyphenate, so F22's `hyphens` advice does not apply.
- **Quotes** in Arabic prose are guillemets `« »`; F1's straight-quote check reads Latin prose only.
- **Tabular figures** (`font-variant-numeric: tabular-nums`) for prices, tables, dashboards and dates, in whichever numeral system the stamp declares.

## 4. Copy and budgets

**Budgets are not relaxed for Arabic.** Gate 58 and the Build step's limits (about 80 words a screen, a headline of seven words or fewer, a hero sentence of twelve, 450 visible words a page) count Arabic words as words. Arabic writes conjunctions, prepositions, the article and pronouns into the word (`وبكتابه` is "and with his book"), so the same message takes fewer Arabic words than English ones; a raised Arabic budget would let more copy through, not the same copy. If a head runs long, it is long. sloplint counts every script since this edition; before it, Arabic words counted as zero and Arabic pages escaped gate 58 entirely.

**Gate 19 in Arabic.** The parenthetical dash (الجملة الاعتراضية) is permitted in Arabic prose. These are the Arabic tells sloplint fails or flags (folded for hamza, alef and tashkeel):

- Fail: في عالم اليوم المتسارع · في ظل التطور المتسارع · تجربة سلسة · سلسة ومتكاملة · ارتقِ بأعمالك · ثورة في عالم · مصمم خصيصاً لـ · كل ما تحتاجه في مكان واحد · أطلق العنان · لا مثيل له
- Warn (honest uses exist; confirm or cut): الحل الأمثل · نقلة نوعية · إلى آفاق · رحلتك نحو · شريكك الموثوق · الريادة والتميز · في عصرنا الحالي · جميع الحقوق محفوظة · اكتشف / اقرأ / اعرف المزيد

Also refuse, unlinted: a head that is a slogan with no noun from the product; three-part rhymed lines (سجع) as filler; English buzzwords transliterated (حلول ذكية مبتكرة سحابية) where a plain Arabic noun exists.

**Waivers in Arabic.** A waiver's reason may be written in Arabic; it must share a word with the page like any other (sloplint folds the article and the alef forms, so «الشعار» meets «شعار»).

## 5. Numerals, dates and locale

- One numeral system a page (92), declared in the stamp. Phone numbers, URLs, codes and version strings stay Western in any case, inside a Latin isolate.
- Format in code with an explicit locale, never a bare `ar` or `ar-SA`: engines disagree on `ar-SA`'s default calendar and digits. Western digits, Gregorian: `ar-SA-u-ca-gregory-nu-latn`. Eastern digits: `-nu-arab`. Hijri (Umm al-Qura): `-u-ca-islamic-umalqura`. With `calendar: both`, follow the organisation's own order; Saudi official correspondence commonly gives the Hijri date first and the Gregorian after «الموافق».
- Currency follows the locale's order: `1,250 ر.س` or `١٬٢٥٠ ر.س`, the symbol after the figure, one space; never a `$`-style prefix copied from a Latin template.

## 6. The Arabic gates

They live in `scripts/sloplint-ar.mjs`, fire only on a page whose content is Arabic (declared `lang="ar"` or `dir="rtl"`, or 40% or more of its letters Arabic), and leave Latin pages untouched. 87 to 89 also run on computed style in the render tier, the authority when the two disagree.

| Gate | Tier | Class | The tell | The fix |
| --- | --- | --- | --- | --- |
| 86 | Floor | M | An Arabic-led page without `lang="ar"` or `dir="rtl"` on `<html>` | `<html lang="ar" dir="rtl">`; islands carry their own `lang` and `dir` |
| 87 | Floor | M/R | Letter-spacing that reaches Arabic text, a non-zero `--tracking-*` token on an Arabic page included | `letter-spacing: 0`; Latin tracking scoped to `:lang(en)` |
| 88 | Floor | M/R | Italic or oblique on Arabic text; an unguarded `<em>`, `<i>` or `<cite>` on Arabic warns | weight, size or colour |
| 89 | Floor | M/R | Arabic heads leaded under 1.15, Arabic prose under 1.6 (under 1.7 warns) | heads 1.15 to 1.40, prose 1.70 to 1.85 |
| 90 | Reflex | M | Physical direction (`margin-left`, `padding-right`, `left:`, `text-align: left`, `float: right`, `border-left`) on an RTL page. Guard: the element is a fixed graphic that must not mirror | logical properties |
| 91 | Reflex | M | A Latin run (email, URL, version, handle, phone) in Arabic text, not isolated. Guard: it reads correctly in the render | `<bdi dir="ltr">` |
| 92 | Reflex | M | Both numeral systems in the prose, or the other one from the stamp's `numerals:`; undeclared warns | one system, declared |
| 93 | Reflex | M | `--font-display` or `--font-body` with no Arabic face in its stack, so Arabic falls to an OS fallback. Guard: a family whose Arabic coverage you can name | an Arabic face from § 3 |

How the Latin gates read on Arabic: 1 is met by any face in § 3 · 38i and 38ii are replaced by 88 · 55a and 55b have no Arabic capitals, 89 holds the leading · 67's untracked labels are 87 · F1 and F22 read Latin prose only · F23 also wants `dir`.

## 7. Bilingual pages

- One language leads the page and sets `<html lang dir>`; the other appears as whole sections or blocks with their own `lang` and `dir`, never alternating sentence by sentence inside one paragraph.
- A language switch is a link to the other page (`hreflang`, the other language's own name: «English», «العربية»), not a toggle that rewrites the DOM in place; place it at the end edge of the nav.
- Each language keeps its own type rules: Latin tracking and Latin leading on `:lang(en)`, the Arabic rules on `:lang(ar)`. `scaffold --lang bilingual` sets the stack and the base for this.
- Budgets apply per screen across both languages; a bilingual screen carries the same 80 words, not 80 of each.
- Mirror the layout, not the content: the image that sits at the start edge in English sits at the start edge (the right) in Arabic.
