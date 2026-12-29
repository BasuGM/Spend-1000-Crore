# Spend ₹10,000 Crore · Phase 1
Run `node scripts/check.mjs` from the extracted folder (tested under Node 24). Read data/products.json in catalogue order. Join sourceIds to data/sources.json by id. Artwork paths are reserved for Phase 3. Keep scripts and tests outside the client bundle.

Prices are integer rupees. Compute totals from quantities, ignoring any saved balance. One of 1,000 blocks represents ₹10 crore. A ₹15 tea fills 0.000015% of one block. Show exact rupees on demand. Quantity caps are design choices, unrelated to market supply. A purchase is legal if the new quantity is within the inclusive range zero to maxQuantity and the balance remains nonnegative.

## Balancing
No single item can exhaust the budget. The search pairs two three-product groups with complementary subtotals. It samples bounded quantities and greedily favors less frequent items. It proves existence, without counting all solutions or establishing difficulty. Each stored example uses six distinct items. The independent replay checks every quantity and subtotal. The proof assumes whole units, full refunds and no fees. Keep answers out of the UI.

After changing the data, regenerate with `node scripts/exact-zero.mjs > tests/solutions/solution-witnesses.json` and rerun checks. The script reads product data directly. The JSON Schema documents the contract. The zero-dependency checker tests business invariants separately.
