# Demo stalls release

- Apply `20261206115000_demo_stalls` to the target database before deploying this revision. It adds a default-false store flag and backfills only the four existing demonstration stall slugs. It does not modify products, payments, orders or stock.
- Demo stalls remain publicly browsable. Arabic and English product pages hide all purchasing controls, and catalogue cards omit quick-add. Both checkout paths use the same server-side eligibility check before any fulfilment, payment or order work. Existing orders keep their prior behavior.
- The merchant dashboard's **معاينة بسطتي / Preview my stall** shows the stall's existing public listing. It does not publish a draft or bypass visibility rules.
- Run `node --import tsx --test tests/catalog/{demo-purchase,buyer-discovery}.test.ts`. The direct guest-confirmation fixture checks that a demo request returns HTTP 403 without invoking shipping checks or a write transaction. It uses isolated fake data, no provider calls and no database writes.
