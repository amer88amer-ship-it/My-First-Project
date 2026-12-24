-- Run once in Supabase SQL Editor before using the updated app.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS barcode text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS expiry_date date;

-- Helpful indexes for invoice lookups and recipe relations.
CREATE INDEX IF NOT EXISTS idx_sales_items_invoice_id ON public.sales_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_purchase_items_invoice_id ON public.purchase_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_recipe_items_recipe_id ON public.recipe_items(recipe_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_name ON public.suppliers(name);
