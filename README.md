# Vantory Web

Frontend for **[Vantory](https://govantory.com)**, an inventory and purchasing app for restaurants and small businesses.

**[Try the live demo](https://govantory.com/demo)** (read-only, sample data; no sign-up needed)

Backend API: [`pantry-backend-v2`](https://github.com/felixram/pantry-backend-v2)

---

## Highlights

- **Fully typed from the database to the UI:** tRPC + React Query, so the backend's types reach every component and an API change breaks the build, not the page.
- **Inventory counts that work offline:** staff open a magic link on their phone, and counts are saved to IndexedDB first, then synced (`src/lib/inventoryCountDB.ts`). A lost signal in a walk-in cooler doesn't lose the count.
- **Demo mode that never calls the server:** a custom tRPC link answers every request in the browser from sample data (`src/lib/demo/`), so the public demo can't touch real data.
- **Fast with large catalogs:** product pickers use virtualized lists (TanStack Virtual), and managers can drag and drop the shelf order used in counts (dnd-kit).
- **Multiple locations:** a location switcher scopes stock, counts and orders.

## Screens

Dashboard · Products · Categories · Suppliers · Locations · Stock and stock movements · Inventory counts and approvals · Purchase orders · Invoices (AI-extracted, person-confirmed) · Reports · Users and roles · Tax rates · Settings

## Tech stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Data:** tRPC 11 client + TanStack React Query 5
- **Auth:** Clerk
- **UI:** Tailwind CSS 4, Radix UI, Lucide icons, Sonner toasts, Recharts charts
- **Forms:** React Hook Form + Zod
- **Offline:** IndexedDB via `idb`

## Project structure

```
src/
  app/(app)/      signed-in pages: dashboard, products, stock, count, invoices…
  app/count-entry phone counting page opened from a magic link
  components/     UI grouped by feature, plus shared/ and ui/
  hooks/          one hook per data concern (useInventoryCount, useStockActions…)
  lib/            tRPC client, money and unit-conversion helpers, demo mode
```

## Running locally

Requires the [API](https://github.com/felixram/pantry-backend-v2) running on port 3030.

```bash
npm install
# .env.local
#   NEXT_PUBLIC_API_URL=http://localhost:3030
#   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
#   CLERK_SECRET_KEY=...
npm run dev        # http://localhost:3001
npm run dev:all    # API and frontend together (expects ../server-v2)
```

## How I built it

I manage a restaurant in Brooklyn and built Vantory to replace our paper counts and hand-checked invoices. I used Claude Code as a pair programmer: I wrote the requirements from real restaurant workflows, then reviewed, debugged and tested the generated code before shipping.

---

Built by **Felix Ramirez**: [LinkedIn](https://www.linkedin.com/in/felixramramirez/) · [GitHub](https://github.com/felixram)
