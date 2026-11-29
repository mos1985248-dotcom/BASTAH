-- Run as the migration owner against an isolated database only.
DO $$
DECLARE
  tbl text;
  client_role text;
  perm text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['daftari_order_item_costs','daftari_budgets','daftari_cash_entries','munira_knowledge_articles','munira_knowledge_gaps'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname=tbl AND c.relrowsecurity) THEN
      RAISE EXCEPTION 'Missing RLS on %', tbl;
    END IF;
    FOREACH client_role IN ARRAY ARRAY['anon','authenticated'] LOOP
      FOREACH perm IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] LOOP
        IF has_table_privilege(client_role, format('public.%I',tbl), perm) THEN
          RAISE EXCEPTION 'Unexpected privilege % on % for %', perm, tbl, client_role;
        END IF;
      END LOOP;
    END LOOP;
    FOREACH perm IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE'] LOOP
      IF NOT has_table_privilege(current_user, format('public.%I',tbl), perm) THEN
        RAISE EXCEPTION 'Server role lacks % on %', perm,tbl;
      END IF;
    END LOOP;
  END LOOP;
END $$;
