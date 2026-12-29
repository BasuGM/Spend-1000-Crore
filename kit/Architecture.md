# Integration plan
Keep the kit as the source of truth. In a new project use a sibling web/ directory. In an existing app preserve its package manager, scripts and unrelated files. Use Next.js App Router, static export and TypeScript. The kit package.json belongs only to the helpers. Copy helpers/, data/ and design/ as siblings under web/src/ so relative imports resolve. Keep the original font paths and license. Copy artwork/Asset-Manifest.json for lookup. Export only optimized assets to web/public/images/. Leave raw masters, prompts, tests and solved baskets out of the app.

## Modules
- app/layout.tsx imports design/spend.css, sets body margin to zero and wraps pages in .spend and a client session provider. Keep public copy static. Use CSS variables for theme and optional Motion for transitions.
- app/page.tsx renders home. Use /spend?category=real-estate etc. Parse only known slugs on the client. Wrap useSearchParams in Suspense if used. Serve exported deep links with a static host supporting directory indexes.
- app/spend/page.tsx owns filters, drawer state and focus. app/results/page.tsx consumes the completed snapshot. Share the basket, product art, amount and grid components across routes.
- Keep the canonical Game in a single Zustand store or equivalent provider. Use selectors so typing into search or updating a timer never rerenders all images. Keep transient pointer state in refs. Browser-only features run after hydration.

## State flow
1. Restore once before allowing writes. Never persist a fresh default over a saved session. The supplied save/restore handle basket and peak only. Store sound separately, default off. If storage fails, retain session state in memory and show a quiet warning.
2. For an order or surprise compute next, ignore unchanged references, then announce crossed(previous,next), save and render. For a hold follow Engine.md. Stop on cancellation and commit the last valid preview once. Flush an active hold before navigating. Avoid applying both pointer and click handlers. Keep undo history in memory.
3. Use remaining, report and grid from the same snapshot. Keep all monetary state in integer rupees. Animation values are presentation only. Avoid rounding near-zero balances to a false win. Display 100% only at exact zero. At ₹15 spent show “less than 0.01%” alongside the exact debit.
4. Suggested completion policy: save a second snapshot under spend.completed.v1 using a storage adapter that remaps the key. Validate version, basket, peak and amount, distinguishing missing storage from an intentionally empty finish. Keep it independent of the live basket. Play again clears both snapshots and undo history, retaining sound. Reset requires confirmation. Handle blocked storage with client navigation and an in-memory snapshot.
5. Generate the share image once per completed snapshot after fonts load. Call share(file) from a user gesture. The provided PNG helper renders text and the grid. Add decoded same-origin personality art to the template if available. Revoke download URLs and dispose animation and audio resources.

## Implementation sequence
1. Run the kit checks. Implement a vertical slice with tea, a luxury item and an airport. Confirm exact balances, mixed blocks and undo. Compare desktop and phone captures before replicating cards.
2. Wire the full dataset, controls, filters, source drawer, persistence, all milestones and comparisons. Keep search and pricing notes usable by keyboard.
3. Finish the home preview, result snapshot, receipt and sharing. Connect approved artwork through the manifest. Keep unresolved art explicit in development.
4. Run Visual-QA.md against actual exported routes. Cover reload, rejected storage, cancellation, reduced motion, all 20 winning fixtures, empty finish and narrow screens. Record actual commands, screenshots and remaining gaps. Re-run after fixes.
