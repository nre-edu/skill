# Manual check

For a harness or model that cannot run Node, so sloplint cannot run: a chat model with no shell, a sandbox that blocks `node`, a pasted-file workflow. It covers the Floor and the most frequent Reflex gates by reading the code; it cannot replace the render tier (contrast, fold, overlap, wrapping at real widths), so the hand-back says **"sweep: manual, render not run"** in the Picks block's last row and names what the user should check in a browser. Never write a pass you did not check line by line (a fabricated pass is itself slop).

Work through the files in one pass, top to bottom, and list each finding as `gate · file:line · what · fix`. Fix every Floor finding before handing back; fix or waive (in the stamp, § 2 of `gates.md`) every Reflex one.

## 1. Floor (never waivable)

- [ ] **48** Every colour and `font-family` past the token block is a `var(--…)`. Search the CSS for `#`, `rgb`, `hsl`, `oklch(` and `font-family:` below `:root`.
- [ ] **10a** No `transition: all`; no animated `width`, `height`, `top` or `left`.
- [ ] **38i** No single italic word inside a roman heading.
- [ ] **34** `overflow-x: clip` on `html` and `body`; no `overflow-x: hidden`, no `100vw`.
- [ ] **50** Image-bearing grid tracks are `minmax(0, 1fr)`; display heads carry `overflow-wrap: break-word; min-width: 0`.
- [ ] **26a, 15** Every link, button and field has a `:focus-visible` style with no transition delay.
- [ ] **27, 62** Every animation and transition has a `prefers-reduced-motion: reduce` fallback; content is in the HTML, not injected by script.
- [ ] **46a** No number, quote, logo or case study the user did not supply.
- [ ] **54, 67** No eyebrow above a heading; no label, tag, nav link or table head in uppercase, small caps or with letter-spacing.
- [ ] **63** No `·`-joined meta strings, no arrow glued to link text, no decorative status dots.
- [ ] **2a, 4, 30a, 47a** No purple-to-blue (or purple-to-pink, cyan-on-dark) gradient, no card inside a card, no emoji as an icon, no drawn browser or OS window.
- [ ] **44b** At 1280 x 800 the headline, the one sentence and the primary action are above the fold: estimate from the hero's padding and type sizes.
- [ ] **58** About 80 words a screen; hero headline 7 words or fewer, one sentence of 12 or fewer; 450 visible words a page. Count Arabic words as words.
- [ ] **44d** The container has a `max-width` and is centred.
- [ ] **20** The CSS opens with the stamp, then the critique line, then any waivers, all in the first 40 lines.
- [ ] **24a** Spacing values use the scale tokens (`var(--space-md)` and its siblings) wherever an equal token exists.
- [ ] **7a** No `#000`, `#fff`, `oklch(0% …)` or `oklch(100% …)` outside the token block.

## 2. Arabic pages (`arabic-rtl.md`)

- [ ] **86** `<html lang="ar" dir="rtl">` when Arabic leads; islands carry their own `lang` and `dir`.
- [ ] **87** No `letter-spacing` other than 0 on any rule that reaches Arabic, and every `--tracking-*` token is 0 (or the base's `:lang(ar) { letter-spacing: 0 !important }` is present).
- [ ] **88** No `font-style: italic|oblique` on Arabic; `em`, `i` and `cite` are set to weight 600 on `:lang(ar)`.
- [ ] **89** Arabic heads `line-height` 1.15 or more; Arabic prose 1.6 or more (1.70 to 1.85 preferred).
- [ ] **90** No `margin-left/right`, `padding-left/right`, `left:`/`right:` alone, `border-left/right`, `text-align: left|right` or `float: left|right`; logical properties instead.
- [ ] **91** Every email, URL, version string, handle or phone number inside Arabic text sits in `<bdi dir="ltr">` or `<span dir="ltr">`.
- [ ] **92** One numeral system in the prose, the one the stamp's `numerals:` names.
- [ ] **93** `--font-display` and `--font-body` each name an Arabic face (§ 3 of `arabic-rtl.md`).
- [ ] **19** None of the Arabic stock phrases in `arabic-rtl.md` § 4.

## 3. Frequent Reflex gates

- [ ] **1** The display face is not Inter, Roboto, Open Sans, Poppins, Lato or a system face.
- [ ] **26b** Buttons and links have `:hover`, `:active` and `:focus-visible` states (all eight on form controls).
- [ ] **37** Three font families at most.
- [ ] **38ii, 38iii** No italic display system, no one accented word in a heading.
- [ ] **74** No framework stock swatch (Tailwind indigo-500, violet-600, slate-900) as a token or utility.
- [ ] **77** Six to nine sections, hero and footer included (five on a thin prompt).
- [ ] **85** The page is built from the job's anatomy (`anatomy.md`), not from a run of figures, steps and an email band.

## 4. What the user checks in a browser

Name these in the hand-back, because only a render shows them: text contrast on every surface (40, 41); the hero at 1280 x 800 and at 375 wide (44b); buttons and nav links not wrapping from 320 to 1920 (49a); no text under an image or a sticky bar (73); for Arabic, that the chosen faces actually loaded (a fallback face is the commonest Arabic failure) and that mirrored icons point the right way.
