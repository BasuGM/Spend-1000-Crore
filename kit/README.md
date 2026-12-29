# Spend ₹10,000 Crore · Development kit

Extract this folder beside your intended app. Open the parent workspace and paste Starter-Prompt.md into your coding agent. Use Node 24. Run npm ci, npm test and npm run typecheck inside the kit. This package tests the library. Create the Next.js app separately. There is no dev server here.

| Start here | Purpose |
|---|---|
| Overview.md | Agreed game and pages |
| Architecture.md | Integration sequence and state boundaries |
| Component-Specs.md | Interaction and layout acceptance |
| DESIGN-clay.md, Phase-3.md | Original visual reference and game-specific CSS |
| Engine.md, Dataset.md, Catalogue.md | Behaviour, arithmetic and price evidence |
| artwork/Art-Direction.md | Instructions for producing the 74 missing illustrations |
| Visual-QA.md | Full-site checks after implementation |

The older Verification.txt and Phase-3-checks.txt are historical helper checks only. The final test command also runs tests/integration.test.mjs. Optional browser checks need Playwright and Chromium as described in Phase-3.md. Neither test renders a finished application.
