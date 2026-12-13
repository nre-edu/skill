# مهارة التصميم (maharat-altasmim): Hallmark Arabic & RTL edition, change log

Derived from Hallmark 2.0.0 (MIT, Nutlope / Together AI, github.com/Nutlope/hallmark). The original LICENSE is kept unchanged in this folder. This edition changes how Arabic pages are designed and checked; Latin pages behave exactly as in the original (verified below).

## What was found in the original

| # | Finding | Effect on an Arabic page |
| --- | --- | --- |
| 1 | The word counters (gate 58, static and render) and the 38iii accent check counted only words containing `A-Z` | Arabic words counted as **zero**: a 23-word Arabic headline and a screen of 222 Arabic words passed with no finding |
| 2 | No check for `lang`/`dir`, tracking, slant or leading on Arabic text | A page with no `dir`, `letter-spacing: 0.05em` on Arabic heads and `line-height: 1.0` passed |
| 3 | The base the scaffold writes sets `letter-spacing: var(--tracking-display)` and `line-height: 1.05` on every head | Every theme, used as it is, tracks and cramps Arabic |
| 4 | The waiver checker strips every character outside `a-z0-9` from the reason | A waiver reason written in Arabic was rejected as boilerplate or as "sharing no word with the page" |
| 5 | Gate 37 counted a font token declared in `tokens.css` and re-declared in the page's stylesheet as two families | Swapping the faces in the page's CSS (the method the previous RTL draft recommended) reported 4 families |
| 6 | Gate 19's copy tells are English only | Arabic marketing filler passed |

## What was wrong in the previous RTL draft (the pasted SKILL.md)

- **The word budget was raised for Arabic** (100 words a screen, 550 a page, a 9-word headline) "for Arabic morphology". Arabic morphology points the other way: conjunctions, prepositions, the article and pronouns are written into the word, so the same message takes fewer Arabic words. The raise also contradicted Floor item 13, which is not waivable. This edition keeps one budget for every script.
- **The Arabic section was appended inside SKILL.md**, taking it to 23,780 bytes against the repository's 19,000-byte cap (kept so the file survives context compaction), while SKILL.md pointed at `references/arabic-rtl.md`, a file that did not exist. The section now lives in that file.
- **It loaded on "the prompt is in Arabic"**; it now loads on the language of the page's content.
- **Bilingual pages, numerals and the calendar were named but not specified**; they are now (`arabic-rtl.md` § 1, § 5, § 7).
- **Its rules were text only**: the linter could not see any of them, so a build could ignore every one and still "pass".

## What changed

- `scripts/sloplint-ar.mjs` (new): gates 86 to 93 and the Arabic half of gate 19. They fire only on a page whose content is Arabic.
- `scripts/sloplint.mjs`: words counted in every script; Arabic waiver reasons; gate 37 follows the cascade for re-declared font tokens; the Arabic gates registered with their tiers.
- `scripts/sloplint-render.mjs`: the screen word budget and the section word count count every script; gates 87 to 89 checked on computed style (what the browser actually draws).
- `scripts/theme.mjs`: `scaffold --lang ar|bilingual` pairs a verified Arabic face for each of the catalog's twelve display classes, zeroes tracking, appends the Arabic base to `base.css`, prints the font link and the stamp fields.
- `SKILL.md`: Floor item 17; item 16's no-Node fallback; the Ask-once Arabic line; the load and scaffold pointers (18,954 bytes, under the cap).
- `references/arabic-rtl.md` (new), `references/manual-check.md` (new), `references/gates.md` (the Arabic table), `references/flow.md` (other harnesses and chat-only models).
- `PORTABLE.md` and `portable/maharat-altasmim-prompt.md` (new): installing in any harness, and a 6,600-character prompt for chat models with no shell.
- Fixtures `arabic-fail` and `arabic-pass` (asserted by `refcheck.mjs`) and `scripts/fixtures/arabic/arabic.test.mjs` (six tests).

## Verification

- The original's ten lint fixtures give byte-identical findings before and after the change.
- The original test suite: 16 pass, 0 fail, 7 skipped, the same before and after (the skips are browser tests that need four environment variables).
- `refcheck.mjs`: clean, including the two new Arabic fixtures.
- The Arabic tests: 6 of 6 pass, including all twelve display classes scaffolded with `--lang ar` without firing 87, 89 or 93.
- Render tier run in Chrome on the failing and passing Arabic pages: the failing page reports the 222-word screen and the computed tracking, slant and leading; the passing page reports none.
- The Arabic faces were checked against Google Fonts' `METADATA.pb` (subset `arabic`) for the 26 Google Fonts faces this edition names; the system and commercial faces in `ARABIC_FACES` are listed from their vendors, not checked here.

## Known limits

- The static tier reads the cascade approximately; the render tier (`--render`) is the authority for 87 to 89. Without a browser, a class selector that overrides the Arabic base at equal specificity can slip past the static check.
- Gate 91 flags the first unisolated Latin run per page, not every one.
- Directional icon mirroring is judged, not linted: sloplint cannot tell an arrow from a logo.
- The chat-only path (no Node) checks by reading the code; contrast, the fold and wrapping need a browser.
