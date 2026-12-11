# 🎨 Design Consistency Audit — mein-woerterbuch (Lab, 2026-12-11)

Status legend: 🔴 inconsistency · 🟡 optimization · 🟢 better-design idea · ✅ done

Scope: `app.css` (~2,400 lines) + button/icon patterns across the app.

---

## 🔴 Inconsistencies

**1. No focus ring for keyboard users — accessibility gap** — ✅ DONE (Batch 1)
Zero `:focus-visible` styling in the whole file; only `.spell-input:focus` (line ~1924) shows focus. Keyboard/screen-reader users get no "you are here" marker. Highest-priority accessibility fix.

**2. Border-radius is a free-for-all — ~17 different values** — 🟡 PARTIAL (tokens defined; per-component migration is optional follow-up)
Token `--radius-card` (15px) exists but most components hardcode their own: 2,3,5,6,7,8,9,10,11,12,13,14,16,18,19,22px + `50%` + `999px`. Big action buttons range 11–14px (`cheat-btn` 11, `quiz-opt-btn` 13, `next-q-btn` 13, `rate-btn` 14). No rhythm; tweaks don't propagate.

**3. Z-index is chaotic — 27+ ad-hoc numbers** — ✅ DONE (Batch 3: 9-token layer scale; internal stacking values intentionally kept literal)
In use: 1–12, 20, 23, 24, 36, 44, 45, 48, 50, 80, 90, 94, 95, 96, 98, 100, 105. No layering rule (e.g. modals=100, nav=50, overlays=10). Source of stacking bugs.

**4. Touch targets below the 44×44px safe minimum** — ✅ DONE (Batch 2: invisible 44×44 ::after tap area on all 7 icon-button classes)
- `.mini-ico-btn` 28×28 (line ~877)
- `.info-dot-btn` 28×28 (line ~508), 25×25 in filters (line ~589)
- `.pod-btn` 30×30 (line ~447)
- `.icon-circle-btn` 30×30 (line ~324)
- `.tool-ico-btn` 31×30 (line ~1051)
- `.gp-close` 28×28 (line ~2070)
Visual size can stay small; invisible tap area should pad out to 44px.

## 🟡 Optimizations

**5. "Warning/gold" color family duplicated with near-identical hexes** — ✅ DONE (Batch 4: 7 palettes → --warn-bg/ink/border; orange SRS "again" family kept separate on purpose)
6+ near-identical alert palettes: `#fff2d4`/`#8c4700` (~399), `#fff5d6`/`#7d4e00`/`#f0d07a` (~883), `#fff2e6`/`#f3b884`/`#a64b00` (~1862), `#fff0d6`/`#9c4a00` (~1807), `#fff1cc`/`#a84f00` (~2133), `#ffd970`/`#ffca3a`/`#3d2a00` (~336, 377). Suggest tokens `--warn-bg / --warn-ink / --warn-border`; same for recurring `#e67e22`.

**6. ~50 hardcoded `#fff`/`#ffffff` outside theme block** — ✅ DONE for accent buttons (Batch 4: 5 accent-bg buttons → --on-accent; remaining #fff are on dark overlays = legitimate)
Mostly legitimate (white text on accent). Tokenize as `--on-accent`.

**7. Circular-icon vertical centering (user-reported)** — ✅ DONE (Batch 2: real cause found — tool-ico-btn/qs-ico-btn/info-dot-btn were missing line-height:1 + padding:0; shared base fixes all)
CSS technique is already consistent (`display: grid; place-items: center; line-height: 1; padding: 0`). The slight misalignment is almost certainly **emoji font metrics**, not CSS. Fix approach: nudge font-size or tighten line-box; test one button in phone preview first.

## 🟢 Better-design ideas

**8. Tiny "design token" layer** — ✅ DONE (Batch 1: radius + z-scale + warn + on-accent tokens in :root)
~10 new variables: `--radius-sm/md/lg/pill` (8/13/18/999), `--z-nav/--z-overlay/--z-modal/--z-toast` (50/90/100/110), `--warn-bg/--warn-ink/--warn-border`, `--on-accent`. No visual change; stops future drift.

**9. Shared `.icon-btn` base class** — ✅ DONE (Batch 2: grouped-selector base, no HTML/JS refactor needed)
7+ circle/square icon buttons each re-declare grid centering, border, cursor. One base class + size modifiers cuts duplication and makes the 44px tap fix a one-line change.

**10. Consistent "press" feedback** — ✅ DONE (Batch 2: uniform :active scale(0.92) on all 7 icon buttons)
Some buttons have `:active { transform: scale(0.92) }` (`qs-ico-btn` ~375, `care-swap-btn` ~2141), most don't. Uniform press state = more app-like feel.

---

## Recommended priority (Rock's order)
1. **#1 focus rings** (accessibility, quick win)
2. **#8 design tokens** (prevents all future drift)
3. **#4 touch targets** (real phone usability)
4. **#3 z-index cleanup** (prevents bugs)
5. Rest is polish.

## Progress log
- 2026-12-11: Audit delivered in chat; saved to this file 2026-12-12 after compaction scare.
- 2026-12-12 Batch 1: tokens (#8) + focus rings (#1) + --on-accent defined.
- 2026-12-12 Batch 2: shared icon-button base (#9) + 44px tap area (#4) + press feedback (#10) + centering fix (#7).
- 2026-12-12 Batch 3: z-index layer scale (#3) — only number changed app-wide: podcast-bar 23→24 (safe, in-flow bar).
- 2026-12-12 Batch 4: warn palette unification (#5) + accent-button --on-accent (#6).
- Sanity checks: braces balanced (713/713), all tokens defined, server serves fresh CSS, phone preview opened.
- Remaining optional follow-up: migrate component border-radius values onto --radius-* tokens (#2, cosmetic, no behavior change).