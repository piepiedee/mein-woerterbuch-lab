# 📚 CHANGELOG & Reference Archive

Backup / future-reference file. **Read on demand only** — not for every chat. The lean, always-loaded state lives in `PROJECT_HANDOFF.md`.

---

## A. Feature Catalog (v7.6, moved from handoff Section 3)

### Tab 1 — 🔍 Wörterbuch (Smart Dictionary)
- Instant 6-tier ranked search (`90ms` debounce across German, Chinese, and English definitions) with scope selector (`Alles`, `Nur Wort`, `Nur Satz`, `Nur Bedeutung`), recent-30 history, iOS-keyboard-safe `✖️` clear, and **`visualViewport` keyboard pinning** (`--kb-lift` + `body.kb-open`) so the search bar stays right above the mobile keyboard.
- Color-coded `der / die / das` cards, unified `A2 · E1` pills, word-ending hints (`💡`), verb cross-linking (`Prät:`, `sein`, `sich`, `+Präp.`), `文/A` sentence translation toggles, global **📻 Podcast** (`▶️` / `⏸️`), and **`中 / EN / 🌐`** definition switch (`⚙️` quick menu + `📊 Stand`).

### Tab 2 — 🎤 Laut lesen (3D Pack Carousel + Museum Ceremony + Swipe Mode)
- **Default Pack Carousel (`packMode: true`)**: Compact Hero Header (`4,119 Wörter` + status pill + 10-cell daily bar), enlarged 3D WebGL foil pack (with real-time spinning Earth globe on `Alle`), **`⬅️` / `➡️` carousel arrows + body-swipe pack switching + pack pills** (`⚡ Mix`, `Alle`, `A1`, `A2`, `B1`, `⭐`, `🔁`), and `Karten ×1–×5` selector.
- **Dynamic Seal Tear → Museum Card Ceremony**: Dragging right across the top seal (`relY < 0.28`) pours out tall dynamic light rays & shooting stars up to the header, then a calm 1–5 card reveal ceremony (`1 / 5` header, `.foil-skin` dissolve, 3D `revealFlip`, `.holo-sheen`, `.foil-glare` tilt, SRS `.twinkles`, **3-column Museum SRS Timeline** `Stufe | Gedächtnis | Intervall` with gold dot, auto-shrinking long words, **`▶️` Pack Auto-Play All Cards**, and `✨ Nächste Karte ➡️` / `🎁 Nächstes Pack ➡️` CTA).
- **Manual Swipe Mode & Expandable Toolbar**: Switch via `🃏 Swipe-Modus` / `🎁`! Slim **1-row daily target bar** (`🎯 0/15 [====] 🔥 0`), `⚡ 5-Min-Mix` option inside `🎚️` filter drawer, expandable toolbar `[▶️ Auto-Play | 🎁 | 0/0 | ➡️]` expanding to `[⚡ Auto-Ton (default ON) | 🎧 | 🔀 | 🙈 Ohne Gekonnte]`. Manual swiping/marking (`✅`/`🔁`) keeps Auto-Play running, alongside 30s Echo-Studio (`🎤` / `🗣️` / `🔁`).

### Tab 3 — 🎮 Spiele & 📘 Grammatik
- Bottom `[🔤 Wörter | 📘 Grammatik]` switcher + `🎚️` filter drawer with **`[⬜ / ☑️]` multi-select** (narrowing levels with `⭐` / `🔁` and level-specific units), matching chip-row layout in Grammatik with `📓 Vokabelheft` integrated.
- **6 Word Games** + **6 Grammatik Modes** (Satz-Umbau, Tap-the-Mistake, Grammatik-Blitz, Dialog-Antwort, Stammformen-Sprint, Verben+Präp., Phonetik Echo-Studio, Kurz-Spickzettel), unified emoji icons (`➡️`, `⬅️`).

### Tab 4 — 🌱 Lebendiger Wörter-Garten
- Panoramic 2× pixel-art world, 6 skies, 4 seasons + holidays, 10 collectible cats, wildlife visitors, self-healing 0-KB Music Box (`🎶`), **10s idle panoramic auto-pan**.
- 3 daily meal slots (`🌅 Morgen`, `☀️ Nachmittag`, `🌙 Abend`), standalone **1-portion `Futternapf` bowls** (`plot.food` `0`/`1`, smart per-bowl cat targeting, live UI update), 1-question Care Quiz, 5/5 rescue challenge.

### Tab 5 — 📊 Stand & UI Polish
- Compact top header, 30-day heatmap, 150-action audit trail, `中 / EN / 🌐` definition selector, granular font/density/handedness controls, JSON backup/import, Secret Cheat Door.

---

## B. Design Audit — Full Findings & History (2026-12-11/12)

Status legend: 🔴 inconsistency · 🟡 optimization · 🟢 better-design idea · ✅ done
Scope: `app.css` (~2,400 lines) + button/icon patterns.

### 🔴 Inconsistencies
1. **No focus ring for keyboard users** — ✅ DONE (Batch 1): `:focus-visible` ring added.
2. **Border-radius free-for-all (~17 values)** — 🟡 PARTIAL: token `--radius-card` exists; per-component migration optional (only open item).
3. **Z-index chaotic (27+ ad-hoc numbers)** — ✅ DONE (Batch 3): 9-token layer scale `--z-bar`→`--z-toast`; internal stacking values intentionally literal; only number changed app-wide: podcast-bar 23→24.
4. **Touch targets below 44×44px** — ✅ DONE (Batch 2): invisible 44×44px `::after` tap areas on all 7 icon-button classes (`.mini-ico-btn`, `.info-dot-btn`, `.pod-btn`, `.icon-circle-btn`, `.tool-ico-btn`, `.gp-close`, etc.).

### 🟡 Optimizations
5. **Warning/gold palettes duplicated (6+ near-identical hexes)** — ✅ DONE (Batch 4): 7 palettes → `--warn-bg/ink/border`; orange SRS "again" family kept separate on purpose.
6. **~50 hardcoded `#fff` outside theme block** — ✅ DONE for accent buttons (Batch 4: 5 accent-bg buttons → `--on-accent`); remaining `#fff` on dark overlays are legitimate.
7. **Circular-icon vertical centering (user-reported)** — ✅ DONE (Batch 2): real cause was `tool-ico-btn`/`qs-ico-btn`/`info-dot-btn` missing `line-height:1; padding:0`; shared base fixes all.

### 🟢 Better-design ideas
8. **Design token layer** — ✅ DONE (Batch 1): `--radius-sm/md/lg/pill`, `--z-*`, `--warn-*`, `--on-accent` in `:root`.
9. **Shared `.icon-btn` base class** — ✅ DONE (Batch 2): grouped-selector base, no HTML/JS refactor.
10. **Consistent press feedback** — ✅ DONE (Batch 2): uniform `:active scale(0.92)` on all 7 icon buttons.

### Sanity checks (Batch 1–4)
Brace balance 713/713, no undefined CSS vars (JS-set runtime vars excluded), server serves fresh CSS, phone preview verified.

---

## C. Milestone Log

- **v7.6** (`feat(v7.6): add swipeable 3D pack carousel, museum card timeline, expandable Lesen toolbar, and iOS audio/keyboard fixes`): full-size swipeable Pack Carousel + tall seal-open light beams, 3-column Museum SRS timeline, Pack Auto-Play All Cards, expandable Lesen toolbar, 1-row daily target bar, long-word auto-shrink, `visualViewport` keyboard-pinned search, iOS `AudioContext` "interrupted" recovery.
- **Icons Pass 1** (Lab, Dec 2026): `icons.js` created (now 86 entries incl. `lab: 🧪`); 205 standalone-quoted emoji → `ICONS.xxx` across 5 files: app.js (66), garden.js (66), grammar.js (39), garden_art.js (28), lesen_pack.js (6). Embedded decorations in longer text and comments left as-is; `⏸`/`⏸️` unified to `ICONS.pause`. **Pass 2 deferred**: template literals (`` `📢 ${msg}` ``) and 11 decorative CSS pseudo-element emojis stay hardcoded.
- **AGENTS.md tracking**: was gitignored for privacy (commit `33f33a4`), re-added to repo 2026-12-12 by Zhigang's decision. `.gitignore` now effectively empty (except `screenshots/`).
- **Lab ops** (2026-12-12): Rule 7 upgraded to headless-Edge screenshot + visual inspection; `screenshots/` gitignored, 3-day retention; Edge requires absolute `--screenshot` paths. Lab Pages sync habit: `git push lab bionic/preview:main` at milestones; stable `origin` untouched. Latest lab commits: `17bf6ea`, `e17239b`.
- **2026-12-13**: Context raised 65k→96k, slots 4→1 (verified via `n_ctx_slot = 98304`, `n_slots = 1`); AGENTS.md translated to English + streamlined; Rule 10 Context Watchdog added; handoff/audit slimmed, details archived here.
- **Test Sweep Harness** (2026-12-18, Lab): `tests/sweep.js` — zero-dependency Node 22 + CDP UI sweep (fresh throwaway headless Edge, real `Input.dispatchMouseEvent` events at 390×844, auto-cancel JS dialogs, collects console/network/exceptions, screenshots + JSON/MD reports in `tests/reports/`). Phase 1 per TEST_PLAN §7 (Stand page + 5 modals + search flow + nav): **36/36 pass, 0 exceptions, 0 console errors, 0 network issues**. Findings: global pointerdown (app.js:3396) collapses open filter docks on any outside tap — by design, sweep reopens docks before re-entering modals; gameModal is ✖️-close only (intentional, app.js:3389 list). TEST_PLAN §5 progress table updated for the three Phase-1 rows.
- **Filter multi-select confirm** (`928328b`, 2026-12-20, Lab): tapping a level chip (A1/A2/B1…) in a filter dock is now a *preview* — matching cards light up dimmed (`.word-card.preview-pending`, opacity 0.55) and the unit strip shows a dashed-border `.unit-chip.confirm-pending`, but nothing is selected yet. You must tap "Alle …" (or a specific unit) to actually confirm; `openDictUnits`/`openPracticeUnits`/`openGameUnits` and grammar's `allUnitBtn` clear the pending state. Implemented via a per-dock `pendingLvl` array (deliberately *not* persisted to `saveProgress`); `matchesMultiScope` passes a level through when it has no units yet, which naturally yields the preview. Covers dict/practice/game/grammar docks. Verified by focused CDP script (8 checks) + full sweep 36/36.
- **Games auto-read + action row** (`b88c7ff`, 2026-12-20, Lab): all 6 garden games (cloze/gender/listen/sentence/spell/rescue) now (a) auto-read the question aloud *before* answering — gender previously had no pre-read, now plays `item.aw`; (b) auto-read the example sentence *after* answering via new `playAnswerSentence(item)` (falls back to the word when there is no `item.ex`); (c) force the translation visible with `renderExampleWithTransHtml(item, '', true)` — new optional `forceShowTrans` param on `renderExampleWithTransHtml` (app.js, default `false`, backward compatible). gender + spell feedback previously showed only word+anatomy; they now include the example sentence with its translation. The old sticky bottom-corner button group (`.game-corner-group`, column layout pinned to the popup corner) is replaced by `.game-action-row` — one row of three equal columns (🔊 Wort · ➡️ Next · 💬 Satz) sitting *between* the answer options and the answer reveal; Next is now always present (no longer injected after answering) so you can skip a question before answering. `startCareQuiz` (garden mechanism, no corner group) intentionally left out of scope. Verified by focused CDP script (action-row order WNS, position between options and reveal, pre/post-answer audio spy, visible translation) + full sweep 36/36.
- **user_feedback fixes ①②④** (`73b9767`, 2026-12-20, Lab): ① **Garden cats now eat bowl food when hungry** — removed the `actor.hunger < 65` eat-gate in `chooseNextUtilityGoal` (garden.js) that fought the meal-slot system: after 2 feeds `hungerFloor` rises to 75 (`feedsToday>=3?92 : 2?75 : 1?58 : 18`), so a cat with an open meal slot + food in the bowl refused the 3rd bowl. The eat decision now depends only on `!cs.fedSlotsToday[curSlot.key]` + a free bowl existing. Added `makeBowlGoal(b)` helper (dedupes goal-building) + `sendHungryCatsToBowl()`, called from `triggerBowlFillQuiz` onComplete, so hungry cats set off for the bowl the moment food lands (matches the toast promise; skips rain / already-fed slot / claimed bowl). ② **Card-mode ▶️ auto-play follows the hand setting** — `.pack-cta-row` (▶️ auto-play + ✨ next) now uses `html[data-hand="left"]{justify-content:flex-start}` / `html[data-hand="right"]{justify-content:flex-end}`, matching the `.handed-actions` thumb-side pattern (app.css). The practice-dock ▶️ (`autoShadowBtn`) was already mirrored via `.practice-dock-row` row-reverse. ④ **Garden header merged into one row** — removed season pill (`#gardenSeasonPill`), care hint (`.garden-care-hint`) and second row (`.garden-sub-bar`) from index.html + their CSS + garden.js refs; res pills (❤️🌱) + all 6 icons (ℹ️🐾🎵🌤️🧹⛶) now sit in a single `.garden-top-bar`. `env.seasonLabel` is still used by the weather pill + cheat button, so nothing is lost. Verified by focused CDP script: bug-state repro (cat `mimi` with `feedsToday=2`, hungerFloor 75 > old gate 65) actually ate the bowl food in ~9–10s (`food=0` + `slotFed=true` + diary "Hat aus dem Futternapf gefressen"); packCtaRow computed `justify-content` flex-end/flex-start + real 274px thumb-side movement; dock ▶️ mirrors (5px→240px); header one row with 6 icons, no season pill. Plus full sweep 36/36, 0 console errors.