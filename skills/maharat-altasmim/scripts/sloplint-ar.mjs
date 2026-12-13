/* sloplint-ar: the Arabic and RTL gates (86 to 93) for sloplint. Zero dependencies.
 * Loaded by sloplint.mjs; every check is a no-op on a page that is not Arabic, so Latin builds are unchanged.
 * Gate text and tiers: references/arabic-rtl.md § 6. */

export const AR_TIERS = {
  '86': 'floor', '87': 'floor', '88': 'floor', '89': 'floor',
  '90': 'reflex', '91': 'reflex', '92': 'reflex', '93': 'reflex',
};

const AR_LETTER = /\p{Script=Arabic}/u;
const AR_LETTER_G = /\p{Script=Arabic}/gu;
const LATIN_LETTER_G = /\p{Script=Latin}/gu;

/* Faces checked against Google Fonts' METADATA.pb (subset "arabic"). Extend when a project brings its own. */
export const ARABIC_FACES = new Set([
  'ibm plex sans arabic', 'alexandria', 'readex pro', 'amiri', 'noto naskh arabic', 'noto sans arabic', 'noto kufi arabic',
  'cairo', 'baloo bhaijaan 2', 'tajawal', 'rubik', 'lalezar', 'changa', 'vazirmatn', 'almarai', 'el messiri', 'reem kufi',
  'markazi text', 'lateef', 'harmattan', 'scheherazade new', 'mada', 'aref ruqaa', 'zain', 'kufam', 'marhey',
  // common system and commercial faces with Arabic coverage
  'tahoma', 'arial', 'segoe ui', 'geeza pro', 'sf arabic', 'dubai', 'sakkal majalla', 'traditional arabic', 'simplified arabic',
  'noto naskh arabic ui', 'noto sans arabic ui', 'thmanyah sans', 'thmanyah serif', 'ge ss', 'ge ss two', 'diodrum arabic', 'frutiger arabic',
]);

/* Arabic copy tells, the Arabic half of gate 19. Literal stock phrases, matched loosely on hamza and alef forms. */
const TELLS_AR = [ // [phrase, grade]: FAIL for marketing filler, WARN where the phrase has honest uses
  ['في عالم اليوم المتسارع', 'FAIL'], ['في ظل التطور المتسارع', 'FAIL'], ['تجربة سلسة', 'FAIL'], ['سلسة ومتكاملة', 'FAIL'],
  ['ارتق بأعمالك', 'FAIL'], ['ارتقي بأعمالك', 'FAIL'], ['ثورة في عالم', 'FAIL'], ['مصمم خصيصا ل', 'FAIL'], ['مصممة خصيصا ل', 'FAIL'],
  ['كل ما تحتاجه في مكان واحد', 'FAIL'], ['أطلق العنان', 'FAIL'], ['لا مثيل له', 'FAIL'],
  ['الحل الأمثل', 'WARN'], ['نقلة نوعية', 'WARN'], ['إلى آفاق', 'WARN'], ['رحلتك نحو', 'WARN'], ['شريكك الموثوق', 'WARN'],
  ['الريادة والتميز', 'WARN'], ['في عصرنا الحالي', 'WARN'],
  ['جميع الحقوق محفوظة', 'WARN'], ['اكتشف المزيد', 'WARN'], ['اقرأ المزيد', 'WARN'], ['اعرف المزيد', 'WARN'],
];
const foldAr = (s) => s
  .replace(/[ً-ٰٟـ]/g, '') // tashkeel and tatweel
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

const ISOLATE_SEL = /(:lang\((en|fr|de|la)\)|\[lang[~|^]?=["']?(en|fr|de)|\[dir=["']?ltr|\.ltr\b|\.en\b|\bcode\b|\bpre\b|\bkbd\b|\bsamp\b|\bbdi\b|\.latin\b|\.mono\b)/i;

export function makeArabicChecks(h) {
  const { report, plainText, getAttr, innerOf, resolveVars, isTokenRule, maskedProse, firstFamily, famKey } = h;

  const htmlTag = (doc) => doc.tags.find((t) => !t.close && t.name === 'html');
  function profile(doc) {
    if (doc._ar) return doc._ar;
    const html = htmlTag(doc);
    const lang = html ? (getAttr(html.attrs, 'lang') || '').trim().toLowerCase() : '';
    const dir = html ? (getAttr(html.attrs, 'dir') || '').trim().toLowerCase() : '';
    const text = doc.text || '';
    const ar = (text.match(AR_LETTER_G) || []).length;
    const la = (text.match(LATIN_LETTER_G) || []).length;
    const share = ar + la ? ar / (ar + la) : 0;
    const declared = /^ar\b/.test(lang) || dir === 'rtl';
    // Arabic when declared, or when Arabic letters are at least 40% of the letters on the page.
    const arabic = declared || (ar >= 20 && share >= 0.4);
    const bilingual = arabic && la >= 40 && share < 0.85;
    doc._ar = { lang, dir, html, share, arabic, bilingual, declared };
    return doc._ar;
  }
  const arabicDocs = (ctx) => ctx.docs.filter((d) => profile(d).arabic);
  const anyArabic = (ctx) => arabicDocs(ctx).length > 0;
  const guarded = (ctx, prop) => ctx.rules.some((r) => /:lang\(ar\)|\[lang[|^]?=["']?ar|\[dir=["']?rtl/i.test(r.selector) && r.decls.some((d) => d.prop === prop));

  // 86 · Document setup: an Arabic page declares lang="ar" and dir="rtl" on <html>.
  function check86(ctx) {
    for (const doc of ctx.docs) {
      if (doc.kind !== 'html') continue;
      const p = profile(doc);
      if (!p.arabic) continue;
      const missing = [];
      if (!/^ar\b/.test(p.lang) && p.share >= 0.5) missing.push(`lang="ar" (found ${p.lang ? `"${p.lang}"` : 'none'})`);
      if (p.dir !== 'rtl' && p.share >= 0.5) missing.push(`dir="rtl" (found ${p.dir ? `"${p.dir}"` : 'none'})`);
      if (missing.length) report(86, 'FAIL', doc.file, p.html ? p.html.line : 1, `Arabic page (${Math.round(p.share * 100)}% Arabic letters) lacks ${missing.join(' and ')} on <html>`, 'Set <html lang="ar" dir="rtl">; mark English islands with lang="en" dir="ltr"');
    }
  }

  // 87 · Tracking on Arabic: letter-spacing breaks the cursive joins.
  function check87(ctx) {
    if (!anyArabic(ctx)) return;
    // base.css from scaffold --lang zeroes tracking on every :lang(ar) element (with !important, which the parser strips);
    // a page that carries that guard is judged on computed style by the render tier instead.
    const hard = ctx.rules.some((r) => /^:lang\(ar\)$/.test(r.selector.trim()) && r.decls.some((d) => d.prop === 'letter-spacing' && /^0(px|em|rem)?$/.test(d.value.trim())));
    if (hard) return;
    const nonZero = (v) => { const s = String(v || '').trim(); return s && !/^(0|0?\.0+)(em|px|rem)?$|^normal$|^inherit$|^initial$|^unset$/.test(s) && !/var\(/.test(s); };
    for (const r of ctx.rules) {
      if (r.keyframes || r.selector === '@font-face') continue;
      for (const d of r.decls) {
        if (isTokenRule(r) && /^--tracking-/.test(d.prop)) {
          if (nonZero(d.value) && !guarded(ctx, 'letter-spacing')) report(87, 'FAIL', r.file, d.line, `${d.prop}: ${d.value} on an Arabic page`, 'Set every --tracking-* token to 0 (theme.mjs scaffold --lang ar does it); tracking only inside lang="en" islands');
          continue;
        }
        if (d.prop !== 'letter-spacing') continue;
        if (ISOLATE_SEL.test(r.selector)) continue;
        const v = resolveVars(d.value, ctx.tokens);
        if (nonZero(v)) report(87, 'FAIL', r.file, d.line, `letter-spacing: ${trim(v)} on ${trim(r.selector)}`, 'letter-spacing: 0 on Arabic; scope Latin tracking with :lang(en)');
      }
    }
  }

  // 88 · Latin type styles on Arabic: italic, oblique and synthesized slant have no Arabic form.
  function check88(ctx) {
    if (!anyArabic(ctx)) return;
    for (const r of ctx.rules) {
      if (r.keyframes || ISOLATE_SEL.test(r.selector)) continue;
      for (const d of r.decls) {
        if (d.prop === 'font-style' && /italic|oblique/.test(d.value)) report(88, 'FAIL', r.file, d.line, `font-style: ${trim(d.value)} on ${trim(r.selector)}`, 'Emphasis in Arabic is weight, size or colour; never a slant');
        if (/^--font-display$|^--font-body$/.test(d.prop) && /\bitalic\b/i.test(d.value)) report(88, 'FAIL', r.file, d.line, `${d.prop} names an italic face`, 'Roman Arabic faces only');
      }
    }
    for (const doc of arabicDocs(ctx)) {
      const m = /<(i|em|cite)\b[^>]*>\s*[^<]*\p{Script=Arabic}/u.exec(doc.src);
      if (m && !guarded(ctx, 'font-style')) report(88, 'WARN', doc.file, doc.lineOf(m.index), `<${m[1]}> on Arabic text renders a synthetic slant by default`, 'Add em:lang(ar), i:lang(ar), cite:lang(ar) { font-style: normal; font-weight: 600 } (the Arabic base does)');
    }
  }

  // 89 · Cramped Arabic leading: diacritics and descenders need room.
  function check89(ctx) {
    if (!anyArabic(ctx)) return;
    const lhOf = (v) => { const s = String(v || '').trim(); const m = /^(\d*\.?\d+)$/.exec(s); return m ? parseFloat(m[1]) : null; };
    for (const r of ctx.rules) {
      if (r.keyframes || ISOLATE_SEL.test(r.selector) || isTokenRule(r)) continue;
      const lh = r.decls.filter((d) => d.prop === 'line-height').pop();
      if (!lh) continue;
      const v = lhOf(resolveVars(lh.value, ctx.tokens));
      if (v == null) continue;
      const sel = r.selector;
      const head = /(^|[\s,>+~])(h1|h2|h3|h4)\b|\.(display|statement|hero|title|head)/i.test(sel);
      const prose = /(^|[\s,>+~])(body|p|li|blockquote|dd|td)\b|\.(lead|lede|prose|body|copy)/i.test(sel);
      const arSafe = /:lang\(ar\)|\[lang[|^]?=["']?ar|\[dir=["']?rtl/i.test(sel);
      if (head && v < 1.15 && !(guarded(ctx, 'line-height') && !arSafe)) report(89, 'FAIL', r.file, lh.line, `line-height ${v} on ${trim(sel)}`, 'Arabic display 1.15 to 1.30, section heads 1.25 to 1.40');
      else if (prose && v < 1.6 && !(guarded(ctx, 'line-height') && !arSafe)) report(89, 'FAIL', r.file, lh.line, `line-height ${v} on ${trim(sel)}`, 'Arabic body 1.70 to 1.85 at 16 to 18px');
      else if (prose && v < 1.7 && !(guarded(ctx, 'line-height') && !arSafe)) report(89, 'WARN', r.file, lh.line, `line-height ${v} on ${trim(sel)}`, 'Arabic body reads best at 1.70 to 1.85');
    }
  }

  // 90 · Physical direction in an RTL page: left/right where start/end is meant.
  const PHYS = /^(margin|padding|border)-(left|right)(-[a-z]+)?$|^(left|right)$|^border-(top|bottom)-(left|right)-radius$/;
  function check90(ctx) {
    if (!anyArabic(ctx)) return;
    const hits = [];
    for (const r of ctx.rules) {
      if (r.keyframes || r.selector === '@font-face' || ISOLATE_SEL.test(r.selector) || /\[dir=["']?(ltr|rtl)/.test(r.selector)) continue;
      const props = r.decls.map((d) => d.prop);
      const centred = props.includes('left') && props.includes('right'); // left:0; right:0 stretches, direction-free
      for (const d of r.decls) {
        if (PHYS.test(d.prop) && !(centred && /^(left|right)$/.test(d.prop)) && !/^(0|auto|0px)$/.test(d.value.trim())) hits.push({ r, d, what: `${d.prop}: ${trim(d.value)}` });
        if (d.prop === 'text-align' && /^(left|right)\b/.test(d.value.trim())) hits.push({ r, d, what: `text-align: ${d.value.trim()}` });
        if (d.prop === 'float' && /^(left|right)\b/.test(d.value.trim())) hits.push({ r, d, what: `float: ${d.value.trim()}` });
      }
    }
    if (!hits.length) return;
    const f = hits[0];
    report(90, 'FAIL', f.r.file, f.d.line, `${hits.length} physical direction declaration${hits.length > 1 ? 's' : ''} in an RTL page (first: ${f.what} on ${trim(f.r.selector)})`, 'Logical properties: margin-inline-start, padding-inline-end, inset-inline-start, text-align: start, float: inline-start');
  }

  // 91 · Unisolated Latin runs (emails, URLs, versions, handles) inside Arabic text: the bidi algorithm reorders their punctuation.
  const RUN = /[\w.+-]+@[\w-]+\.[\w.-]+|https?:\/\/\S+|\bwww\.[\w.-]+\.\w+|\bv?\d+\.\d+\.\d+\b|(?<![\w])@[A-Za-z_][\w]{2,}|\+\d[\d\s-]{6,}\d/;
  function check91(ctx) {
    for (const doc of arabicDocs(ctx)) {
      if (doc.kind !== 'html') continue;
      const prose = maskedProse(doc);
      const isolated = [];
      for (let i = 0; i < doc.tags.length; i++) {
        const t = doc.tags[i];
        if (t.close || t.selfClosing) continue;
        const dir = (getAttr(t.attrs, 'dir') || '').toLowerCase();
        const cls = getAttr(t.attrs, 'class') || '';
        if (t.name === 'bdi' || t.name === 'code' || t.name === 'kbd' || dir === 'ltr' || dir === 'auto' || /(^|\s)(ltr|latin|en)(\s|$)/.test(cls) || /^en\b/i.test(getAttr(t.attrs, 'lang') || '')) {
          const inner = innerOf(doc, i);
          if (inner) isolated.push([t.end, inner.endPos]);
        }
      }
      const lines = prose.split('\n');
      let pos = 0;
      for (const line of lines) {
        const m = RUN.exec(line);
        if (m && AR_LETTER.test(line)) {
          const at = pos + m.index;
          if (!isolated.some(([a, b]) => at >= a && at < b)) { report(91, 'FAIL', doc.file, doc.lineOf(at), `Latin run "${m[0].slice(0, 32)}" sits in Arabic text unisolated`, 'Wrap it: <bdi dir="ltr">…</bdi> or <span dir="ltr">…</span> (the Arabic base isolates [dir=ltr])'); break; }
        }
        pos += line.length + 1;
      }
    }
  }

  // 92 · Numeral system: one system per page, the one the stamp declares.
  function check92(ctx) {
    const declared = (/\bnumerals:\s*(western|eastern|arabic-indic)\b/i.exec(ctx.stampText) || [])[1]?.toLowerCase();
    for (const doc of arabicDocs(ctx)) {
      if (doc.kind !== 'html') continue;
      const words = plainText(maskedProse(doc)).split(/\s+/);
      let west = 0, east = 0;
      for (const w of words) {
        if (/[A-Za-z@:/]/.test(w)) continue; // URLs, emails, times in Latin islands
        if (/^[\d,.٫٬%/-]+$/.test(w) && /\d/.test(w)) west++;
        if (/[٠-٩۰-۹]/.test(w)) east++;
      }
      if (!west && !east) continue;
      if (!declared && west && east) report(92, 'FAIL', doc.file, 1, `both numeral systems in the prose (${west} Western, ${east} Eastern)`, 'Pick one and declare it in the stamp: numerals: western | eastern');
      else if (declared === 'western' && east) report(92, 'FAIL', doc.file, 1, `${east} Eastern Arabic numeral run(s) on a numerals: western page`, 'Use 0 to 9, or change the stamp');
      else if ((declared === 'eastern' || declared === 'arabic-indic') && west) report(92, 'FAIL', doc.file, 1, `${west} Western numeral run(s) on a numerals: eastern page`, 'Use ٠ to ٩, or change the stamp');
      else if (!declared) report(92, 'WARN', doc.file, 1, `numerals not declared (${west ? 'Western' : 'Eastern'} found)`, 'Add numerals: western | eastern to the stamp');
    }
  }

  // 93 · No Arabic face: the display or body stack has no family with Arabic glyphs, so Arabic falls back to whatever the OS has.
  function check93(ctx) {
    if (!anyArabic(ctx)) return;
    for (const prop of ['--font-display', '--font-body']) {
      const raw = ctx.tokens[prop];
      if (!raw) continue;
      const stack = resolveVars(raw, ctx.tokens).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '').toLowerCase()).filter(Boolean);
      if (stack.some((f) => ARABIC_FACES.has(f) || /arabic|naskh|kufi|ruqaa|nastaliq|thuluth/.test(f))) continue;
      const r = ctx.rules.find((x) => isTokenRule(x) && x.decls.some((d) => d.prop === prop));
      const d = r && r.decls.find((x) => x.prop === prop);
      report(93, 'FAIL', r ? r.file : ctx.docs[0].file, d ? d.line : 1, `${prop} (${trim(stack.join(', '))}) has no Arabic face; Arabic renders in an OS fallback`, 'Pair an Arabic face (arabic-rtl.md § 3), or waive with the family\'s Arabic coverage as guard');
    }
  }

  // 19, Arabic half: stock phrases. Same gate and tier as the English tells.
  function check19Ar(ctx) {
    for (const doc of arabicDocs(ctx)) {
      const prose = foldAr(maskedProse(doc));
      for (const [phrase, grade] of TELLS_AR) {
        const i = prose.indexOf(foldAr(phrase));
        if (i < 0) continue;
        const line = prose.slice(0, i).split('\n').length; // folding keeps newlines, so the line is exact
        const footer = phrase === 'جميع الحقوق محفوظة';
        const link = /المزيد$/.test(phrase);
        report(19, grade, doc.file, line, `Arabic stock phrase: «${phrase}»`, footer ? 'A stock line with no legal effect; cut it unless the owner wants it' : link ? 'Say where the link goes, in its own noun' : 'Say what the thing does, in its own nouns');
      }
    }
  }

  return [check86, check87, check88, check89, check90, check91, check92, check93, check19Ar];
}

function trim(s, n = 48) { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
