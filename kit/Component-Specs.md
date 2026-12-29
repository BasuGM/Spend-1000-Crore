# Component contracts
Use the .spend scope and class names in design/spend.css. CSS supplies the baseline layout. The app supplies semantics, responsive behaviour, dialogs and artwork. The game-specific choices below override generic marketing examples in DESIGN-clay.md.

| Surface | Layout | Interaction and acceptance |
|---|---|---|
| Navigation | 72px desktop, 60px compact | Short labels. Keep Finish visible. Collapse secondary actions before wrapping. Return focus after dialogs. |
| Hero | 1280px max, 7:5 split, 36–72px Inter 500 | Keep the amount readable as a unit. Reserve 4:3 city bounds. Animate once. |
| Comparisons | One illustrated panel, four tabs | Arrow keys switch tabs. Label assumptions and keep preview independent of basket. |
| Category tiles | Five scenes in rows of two and three | Whole tile is one accessible link. Align names and counts independently of illustration height. |
| Shop | 880px catalogue, 40px gap, 360px sidebar at full width | Three cards above 1150px, two from 360–1150px, one below. Sidebar collapses at 980px. |
| Product | 4:3 wash, 16px corners, 24px desktop padding, 12px phone | Centre each isolated object by eye. Reserve title and subtotal height. Use exact amounts in details. |
| Stepper | 44px minus and plus, tabular quantity | Label buttons with product name. Disable at zero, cap or insufficient funds. Explain why. No editable input. |
| Drawer | Right panel or mobile bottom sheet | Show reference amount, assumptions, cap, date reviewed and linked publisher. Focus trap, Escape, close button, restored focus. |
| Wealth panel | 24px inset, compact sticky balance on phones | Show exact debit via balanceFeedback. Expose full remaining rupees. Keep the panel clear of the header and keyboard. |
| Grid | 40 × 25 square cells with category colours from data | Render in CSS pixels after scaling for device pixel ratio. Map pointer to row × 40 + column. List slices, exact value and unused amount. Include a keyboard-accessible category table. |
| Basket | Category subtotals plus full editable list | Support refunds with filters active. Empty state offers return to shop. Keep mobile Finish above safe area. |
| Results | Four metrics, two on tablet, one on smallest phones | Format progress with progressLabel. Match personality by name. Read category shares against the full starting budget. |
| Receipt | Warm paper, 540px maximum, 32px padding, 16px on phones | Align rupees on the right. Let names wrap. Show totals for the whole basket even when collapsed. |

## Movement and type
Use self-hosted Inter 400 for body, 500 for display and 600 for controls. Check both bundled subsets including ₹. Keep headings tightly tracked and counters tabular. Use 96px section intervals, 56px on mobile. Align card rows with 24px gutters, 12px on phones.

Use design/motion.ts. Hover lifts only on precise pointers. Animate debits over 400ms, blocks over 350ms and drawers over 300ms. Retarget from current values on rapid presses. Announce one net change on release. Suppress decorative motion under reduced motion. No endless animation loops.

## Error handling
A missing image keeps its reserved size and product name. Do not claim artwork is complete until all paths are filled. If the catalogue has no affordable matches, offer clear filters and Finish. When native share is cancelled do not start a download. If PNG creation fails, keep the receipt accessible and allow retry.
