# Spend ₹10,000 Crore · Phase 3
Read DESIGN-clay.md for the original reference and README.md for engine wiring. Use Node 24 and npm ci. Run npm test and npm run typecheck. The kit supplies styles and art production instructions. No website or generated illustrations are shipped.

## Apply the styles
Import design/spend.css globally with the relative fonts folder intact. Use a zero-margin body and a .spend root. Use .wrap for the 1280px container and .band siblings for 96px spacing. Keep short controls in .bar, moving secondary actions into a menu before they wrap. Set --head to the measured header height if dynamic.

- Home uses .hero with copy first and artwork second. Place five .tile elements inside .tiles. Set data-cat from category IDs. Use the five gentle washes for repeated cards. Reserve the guide’s saturated colours for isolated editorial scenes.
- Spend uses .shop with the catalogue pane first and .wealth second. Place .toolbar then .catalog in the pane. A .product contains .art > img and .details with h3, .money and .step containing button, output, button. See scripts/layout.cjs for exact markup. Add accessible labels. Mark optional sidebar content .expanded and toggle the data-open attribute on .wealth. Remove the attribute on collapse. Switch to compact wealth at 980px. Two catalogue columns at 360–1150px and one below 360px deliberately adapt Clay to browsing.
- Results uses .hero, .metrics and .receipt with .line rows. Map report().personality to manifest name, including the curly apostrophe. For null, show the brief empty state instead. The Phase 2 PNG remains usable without art.
- design/motion.ts exports durations in ms and transition() in seconds. Connect reduced motion to matchMedia. Cancel the counter on cleanup. Batch hold updates, suppress repeated springs and coalesce crossed milestones.

## Artwork pipeline
Read artwork/Art-Direction.md. Edit subjects.txt in catalogue order or scripts/art.mjs for group scenes. Regenerate with node scripts/art.mjs --write. Verify without writing via node scripts/art.mjs. Each source is relative to raw/. Run node scripts/optimize-images.mjs raw public after generation. This writes into public/images, replacing matching exports. Missing sources fail the command. Review the generated files manually.

## Optional checks
Install Playwright separately and run node scripts/layout.cjs and node scripts/browser-check.cjs with its Chromium installed or CHROMIUM pointing at a compatible executable. See Phase-3-checks.txt and Visual-QA.md. Browser tests cover fixtures only. The image pipeline used synthetic transparent inputs.
