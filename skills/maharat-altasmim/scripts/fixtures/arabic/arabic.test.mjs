import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SCRIPTS = fileURLToPath(new URL('../../', import.meta.url));
const THEMES = join(SCRIPTS, '..', 'references', 'themes');
const theme = (args, cwd) => spawnSync(process.execPath, [join(SCRIPTS, 'theme.mjs'), ...args], { cwd, encoding: 'utf8' });
const lint = (args, cwd) => { const r = spawnSync(process.execPath, [join(SCRIPTS, 'sloplint.mjs'), ...args, '--json'], { cwd, encoding: 'utf8' }); return JSON.parse(r.stdout); };
const gates = (j) => new Set(j.findings.filter((f) => f.grade !== 'WAIVED').map((f) => String(f.gate)));
const AR = ['86', '87', '88', '89', '90', '91', '92', '93'];
const tmp = () => mkdtempSync(join(tmpdir(), 'hallmark-ar-'));

const STAMP = (lang) => `/* Hallmark · shape: Long Document · genre: editorial · theme: Atelier (by request) · job: attend · draw: manual
 * hero: Statement · nav: edge-aligned · footer: mast · imagery: none · signature: the timetable
 * axes: light/roman-serif/cool · posture: restrained · contrast: pass · fold: pass · lang: ${lang} · numerals: western · calendar: gregorian · v2.0.0 */
/* Hallmark · pre-emit critique: P4 H4 E4 S4 R4 V4 · weakest: S, led with the real timetable */
`;
const PAGE = (lang, dir, body) => `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="description" content="ورشة"><title>ورشة</title><link rel="stylesheet" href="page.css"></head><body><main>${body}</main></body></html>`;

test('scaffold --lang ar leads with an Arabic face, zeroes tracking and writes the Arabic base', () => {
  const d = tmp();
  try {
    const r = theme(['scaffold', 'atelier', '--lang', 'ar'], d);
    assert.equal(r.status, 0, r.stderr);
    const tokens = readFileSync(join(d, 'tokens.css'), 'utf8');
    assert.match(tokens, /--font-display: "Noto Naskh Arabic", "Sentient"/);
    assert.match(tokens, /--font-body: "IBM Plex Sans Arabic", "Hanken Grotesk"/);
    assert.doesNotMatch(tokens, /--tracking-[\w-]+:\s*-?0?\.\d/);
    assert.match(readFileSync(join(d, 'base.css'), 'utf8'), /:lang\(ar\) \{ letter-spacing: 0 !important/);
    assert.match(r.stdout, /lang: ar · numerals: <western\|eastern> · calendar: <gregorian\|hijri\|both> · v2\.0\.0 \*\//);
    assert.match(r.stdout, /fonts\.googleapis\.com\/css2\?family=Noto\+Naskh\+Arabic/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('scaffold --lang bilingual keeps the Latin face first and its tracking', () => {
  const d = tmp();
  try {
    assert.equal(theme(['scaffold', 'atelier', '--lang', 'bilingual'], d).status, 0);
    const tokens = readFileSync(join(d, 'tokens.css'), 'utf8');
    assert.match(tokens, /--font-display: "Sentient", "Noto Naskh Arabic"/);
    assert.match(tokens, /--tracking-display: -0\.018em/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('every display class in the catalog maps to an Arabic face (gate 93 stays quiet)', () => {
  const byClass = new Map();
  for (const f of readdirSync(THEMES).filter((x) => x.endsWith('.md') && x !== 'README.md')) {
    const cls = (/^display:\s*(\S+)/m.exec(readFileSync(join(THEMES, f), 'utf8')) || [])[1];
    if (cls && !byClass.has(cls)) byClass.set(cls, f.replace(/\.md$/, ''));
  }
  assert.ok(byClass.size >= 12, `expected the twelve display classes, found ${byClass.size}`);
  for (const [cls, slug] of byClass) {
    const d = tmp();
    try {
      assert.equal(theme(['scaffold', slug, '--lang', 'ar'], d).status, 0, slug);
      writeFileSync(join(d, 'page.css'), STAMP('ar') + '@import url("./tokens.css");\n@import url("./base.css");\n');
      writeFileSync(join(d, 'index.html'), PAGE('ar', 'rtl', '<section><h1>ورشة المقرر الذكي</h1><p>ثلاث ساعات عملية مع أعضاء هيئة التدريس.</p></section>'));
      const g = gates(lint(['index.html', 'page.css'], d));
      for (const a of ['87', '89', '93']) assert.ok(!g.has(a), `${cls} (${slug}) fired gate ${a}`);
    } finally { rmSync(d, { recursive: true, force: true }); }
  }
});

test('a waiver reason written in Arabic is accepted when it shares a word with the page', () => {
  const d = tmp();
  try {
    theme(['scaffold', 'atelier', '--lang', 'ar'], d);
    writeFileSync(join(d, 'page.css'), STAMP('ar') + '/* Hallmark · waive 90 · السهم الزخرفي في الشعار يبقى في مكانه · الشعار رسم ثابت لا ينعكس مع اتجاه الصفحة */\n@import url("./tokens.css");\n@import url("./base.css");\n.mark { margin-left: var(--space-sm); }\n');
    writeFileSync(join(d, 'index.html'), PAGE('ar', 'rtl', '<section><h1>ورشة المقرر الذكي</h1><p>شعار الكلية في أعلى الصفحة.</p><span class="mark">شعار</span></section>'));
    const j = lint(['index.html', 'page.css'], d);
    assert.ok(j.findings.some((f) => f.gate === '90' && f.grade === 'WAIVED'), JSON.stringify(j.findings.filter((f) => f.gate === '90' || f.gate === 'waive')));
    assert.equal(j.summary.rejected, 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('Arabic words count toward the word budgets (gate 58)', () => {
  const d = tmp();
  try {
    theme(['scaffold', 'atelier', '--lang', 'ar'], d);
    writeFileSync(join(d, 'page.css'), STAMP('ar') + '@import url("./tokens.css");\n@import url("./base.css");\n');
    const long = 'نقدم لأعضاء هيئة التدريس في الكلية برنامجاً عملياً لبناء المقررات وتحليل نواتج التعلم وربطها بأدوات التقييم';
    writeFileSync(join(d, 'index.html'), PAGE('ar', 'rtl', `<section><h1>${long}</h1><p>نص قصير.</p></section>`));
    const j = lint(['index.html', 'page.css'], d);
    assert.ok(j.findings.some((f) => f.gate === '58' && /h1 runs 1\d words/.test(f.evidence)), 'the Arabic h1 must be counted');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('a Latin page never fires the Arabic gates', () => {
  const j = lint([join(SCRIPTS, 'fixtures', 'slopped.html')], SCRIPTS);
  for (const a of AR) assert.ok(!gates(j).has(a), `gate ${a} fired on a Latin page`);
});
