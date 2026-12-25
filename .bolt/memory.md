# Project memory

## Product intent & audience

- Cafeteria point-of-sale web app in Arabic; primary surface is the Sales page used by staff to build sales invoices.
- Products live in Supabase (`products` table: name, category, sale_price, stock_quantity, unit); loaded at login and cached locally; sync flow must remain untouched.
- Connected Supabase project may show no public tables externally, but app-side data loading works and is authoritative.

## Brand personality & voice

- Warm, professional cafeteria/POS feel; Arabic-only UI, fully RTL.
- Existing visual identity: teal/gold palette — preserve and extend rather than replace.

## Visual design & UX direction

- Sales page is a visual product gallery: large product cards with real photos (auto-matched by name/category; tasteful fallback image for unmatched items).
- Card shows: photo, Arabic name, category, available quantity, selling price.
- Interaction pattern: tap card → adds to current invoice; out-of-stock items greyed out and non-addable.
- Invoice panel: item thumbnail, +/- quantity steppers (stock-limited), remove button, line total; discount, payment method, credit customer, and save flow unchanged.
- Live search box filters gallery by name or barcode; barcode camera scanner retained (scan filters gallery to that item).
- Mobile-friendly card layout with hover effects.

## Decisions, constraints & rationale

- Do not modify Supabase connection, tables, RLS policies, auth, or business logic; data layer untouched.
- No duplicate products, no fake sales data — all products/prices from existing DB.
- Only the Sales interface and its necessary components may change; all other features preserved.
- No publish/deploy — changes stay in preview until user approves.
- Old dropdown add-to-cart flow removed and replaced by gallery; barcode scan behavior repurposed as gallery filter.

## Open questions & assumptions

- Assumed product photo matching by name/category is acceptable; fallback image covers gaps.
- Supabase table visibility from tooling is unclear — user should confirm data exists in the `products` table if gallery appears empty.