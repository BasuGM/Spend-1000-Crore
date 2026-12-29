# Spend ₹10,000 Crore · Phase 2
This cumulative kit includes Phase 1. Use Node 24. Run npm ci, npm test and npm run typecheck. No runtime packages. Dataset.md covers pricing, caps and the solver. Never ship test baskets in client code.

## Wiring
Copy helpers and data side by side. Preserve JSON imports and enable resolveJsonModule and allowImportingTsExtensions with noEmit. Keep a Game in the store. Use one action at a time. All prices and grid offsets are whole rupees.

```ts
import {fresh,order,crossed,save} from './helpers/game.ts'
import {grid,report} from './helpers/report.ts'
const initial=fresh()
const next=order(initial,'cutting-chai',1)
const notifications=crossed(initial,next)
const cells=grid(next)
const result=report(next)
```

- Hydrate with restore() after mount before enabling saves. Save after committed actions including undo. When save returns false show a session-only notice. Save fresh() on confirmed reset. Undo stores 100 snapshots in memory only. Reprice or migrate saved sessions by bumping the key on catalogue changes.
- For a physical press capture the pointer and start state. Call hold(start,id,sign,elapsedMilliseconds) at t=0 and on animation frames with the same start. Render only on quantity change. Compare successive previews for milestones. Commit once on release, cancel, blur or lost capture. Cancel animation frames on unmount. Suppress the subsequent synthetic click. For keyboard activation use order once. Do not accept overlapping holds. One press stops after 60 seconds. Orders at ₹1 lakh and ₹1 crore slow to 10 and 2 units/sec respectively.
- Pass category slugs, sort asc/desc/default, query and affordable to filterProducts. Surprise samples the full eligible catalogue. Display exact money on request and use the approximate short format in compact spaces. Use tween with normalized elapsed time, never animated values for transactions.
- Render drawGrid at a 40:25 aspect ratio with a DPR-scaled context. Cells are row-major. A mixed cell contains multiple slices. Divide rupees by 100000000 for its fraction. Use text for subpixel purchases. Supply a separate accessible legend. Comparisons are theoretical counts ignoring caps. Hide zero and irrelevant comparisons.
- crossed returns all new milestones. Combine rapid alerts and show only the highest major celebration. Refunds preserve the peak. Sound is opt-in. Resume one AudioContext on user activation before calling cue.
- Personality priority is Collector at 20 distinct products, Minimalist at 75% spent on up to three products, Balanced at 10–35% of spending per category, People's at 100 everyday units and 90% unit share, otherwise highest category spend. Ties follow catalogue order. Empty baskets get no title. These thresholds are adjustable design choices.
- Freeze a report on Finish. Prepare infographic(game) in advance, then call share(file) on a user click. The template uses canvas text and category graphics pending Phase 3 artwork. Cancelled shares stay cancelled. Download-requested indicates initiation only.
- Optional browser test from kit root with Playwright installed and Chromium available: node scripts/browser-check.cjs. Set CHROMIUM to a custom executable path if needed. This is a helper smoke test, not page QA.
