-- Internal financial tables: access is mediated by authenticated server routes.
-- Prisma's database owner retains access; browser-facing roles receive none.
BEGIN;
ALTER TABLE public.daftari_order_item_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daftari_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daftari_cash_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.daftari_order_item_costs, public.daftari_budgets, public.daftari_cash_entries FROM PUBLIC, anon, authenticated;
COMMIT;
