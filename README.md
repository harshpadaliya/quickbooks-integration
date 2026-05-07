# QuickBooks MERN Practical

A MERN application that connects to QuickBooks Online via **OAuth 2.0 (REST)**, stores tokens + company info in MongoDB, and supports **full and delta sync** of Customers and Invoices.

```
QuickBooks/
├── server/    Node.js + Express + Mongoose (TypeScript)
└── web/       React + TanStack Start + Tailwind v4 + shadcn-style UI (TypeScript)
```

## Prerequisites

- **Node.js 20+** (`node -v`)
- **MongoDB** running locally (default URI `mongodb://127.0.0.1:27017/quickbooks_practical`) or a connection string for Atlas
- An **[Intuit Developer](https://developer.intuit.com)** account (free) — sandbox is sufficient for testing

---

## 1. Configure your QuickBooks app

1. Sign in at [developer.intuit.com](https://developer.intuit.com) and open **Dashboard → My Apps → Create an app**.
2. Choose **QuickBooks Online and Payments** scopes and create the app.
3. Open **Keys & OAuth → Development** (use Production keys only when ready to ship).
4. Under **Redirect URIs**, add:
   ```
   http://localhost:4000/api/auth/callback
   ```
5. Copy **Client ID** and **Client Secret** — you'll paste them into `server/.env` below.
6. Under **Sandbox companies** (top-right account menu) ensure you have at least one sandbox company; you'll authorize against it during login.

---

## 2. Backend setup (`server/`)

```bash
cd server
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Edit [server/.env](server/.env):

```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/quickbooks_practical
WEB_ORIGIN=http://localhost:3000

QB_CLIENT_ID=<paste from Intuit dashboard>
QB_CLIENT_SECRET=<paste from Intuit dashboard>
QB_REDIRECT_URI=http://localhost:4000/api/auth/callback
QB_SCOPES=com.intuit.quickbooks.accounting

QB_ENV=sandbox              # or "production"
```

Make sure MongoDB is reachable (`mongosh` or check your Atlas connection), then start the API:

```bash
npm run dev                 # tsx watch on http://localhost:4000
```

Expected logs:

```
[db] connected to quickbooks_practical
[server] listening on http://localhost:4000 (QB_ENV=sandbox)
```

Quick smoke test:

```bash
curl http://localhost:4000/api/auth/status
# -> {"connected":false}
```

---

## 3. Frontend setup (`web/`)

In a second terminal:

```bash
cd web
npm install
npm run dev                 # vite on http://localhost:3000
```

The Vite dev server proxies `/api/*` → `http://localhost:4000` (see [web/vite.config.ts](web/vite.config.ts)), so the frontend always uses relative `/api/...` URLs and OAuth redirects work without CORS gymnastics.

If you need to override the API origin (e.g. backend on a different host), copy [web/.env.example](web/.env.example) to `web/.env` and set:

```env
VITE_API_BASE_URL=http://localhost:4000
```

---

## 4. Run the app

1. Open `http://localhost:3000` — you'll be redirected to `/login`.
2. Click **Login with QuickBooks** → authorize your sandbox company on Intuit's page.
3. You land back on `/` (the dashboard) showing the connected company id, sync buttons, and the Contacts / Invoices tabs.
4. Click the action buttons:
   - **Fetch QuickBooks Contacts** — full sync of customers.
   - **Full Sync Invoices** — full sync of invoices.
   - **Delta Sync Customers** — only customers modified since the latest local `lastUpdated`.
   - **Delta Sync Invoices** — same idea, for invoices.
5. Tables paginate against the backend (10 rows / page, server-driven).
6. Click **Disconnect** to revoke the refresh token and drop the local connection.

---

## MongoDB schema

`quickbookstokens`
```js
{
  _id: ObjectId,
  accessToken: String,
  refreshToken: String,
  companyId: String,             // == realmId
  expiresAt: Date,
  refreshTokenExpiresAt: Date,
  createdAt: Date, updatedAt: Date,
}
```

`customers`
```js
{
  _id: ObjectId,
  customerId: String,            // unique, indexed
  name: String,
  email: String,
  lastUpdated: Date,             // mirror of QuickBooks MetaData.LastUpdatedTime
  createdAt: Date, updatedAt: Date,
}
```

`invoices`
```js
{
  _id: ObjectId,
  invoiceId: String,             // unique, indexed
  customerId: String,            // CustomerRef.value from QuickBooks
  amount: Number,
  status: String,                // "Paid" | "Open" (derived from Balance)
  invoiceDate: Date,
  lastUpdated: Date,
  createdAt: Date, updatedAt: Date,
}
```

---

## API surface

| Method | Path                            | Purpose                                                     |
|-------:|---------------------------------|-------------------------------------------------------------|
| GET    | `/api/auth/status`              | `{ connected, companyId?, expiresAt? }`                     |
| GET    | `/api/auth/connect`             | 302 → Intuit OAuth authorize URL                            |
| GET    | `/api/auth/callback`            | OAuth callback — exchanges code for tokens, stores them     |
| POST   | `/api/auth/disconnect`          | Revokes refresh token + drops local row                     |
| GET    | `/api/customers?page=&pageSize=`| Paginated list of local customers                           |
| POST   | `/api/customers/sync`           | Full sync (upsert all customers from QuickBooks)            |
| POST   | `/api/customers/sync/delta`     | Delta sync (only modified since latest local `lastUpdated`) |
| GET    | `/api/invoices?page=&pageSize=` | Paginated list of local invoices (joins customer name)      |
| POST   | `/api/invoices/sync`            | Full sync of invoices                                       |
| POST   | `/api/invoices/sync/delta`      | Delta sync of invoices                                      |

Pagination defaults: `page=1`, `pageSize=10` (max `100`). List responses return:

```json
{ "items": [...], "count": 10, "page": 1, "pageSize": 10, "total": 42, "totalPages": 5 }
```

---

## How sync works

- **Full sync** runs `SELECT * FROM Customer/Invoice` against the QuickBooks query endpoint, paginated 1000 rows at a time via `STARTPOSITION`, then upserts each row by `customerId`/`invoiceId`.
- **Delta sync** computes `since = max(lastUpdated)` from the local collection, sends `If-Modified-Since: <since>` **and** appends `WHERE Metadata.LastUpdatedTime > '<since>'` to the SQL (the WHERE clause does the real filtering — the header is included per the brief). On an empty collection it falls back to a full sync.
- **Token refresh** — the QBO axios client checks `expiresAt` before each request and refreshes via `grant_type=refresh_token` if within 60 seconds of expiry. A 401 from QBO also triggers one transparent refresh-and-retry.

---

## Project layout

```
server/src/
├── index.ts                       Express bootstrap
├── config/env.ts                  Zod-validated env vars
├── db/connect.ts                  Mongoose connection
├── lib/pagination.ts              page/pageSize parsing helper
├── models/                        QuickbooksToken, Customer, Invoice
├── services/quickbooks/           OAuth + axios client + entity fetchers
├── services/sync/                 syncCustomers, syncInvoices
├── routes/                        auth, customers, invoices
└── middleware/                    errorHandler, requireConnection

web/src/
├── routes/login.tsx               "Login with QuickBooks"
├── routes/index.tsx               Dashboard (sync buttons + tabs + tables)
├── components/CustomersTable.tsx  Server-paginated TanStack Table
├── components/InvoicesTable.tsx   Server-paginated TanStack Table
├── components/SyncButtonBar.tsx   The four sync buttons
├── components/ui/                 shadcn-style primitives (button, card, table, tabs, …)
├── api/client.ts                  Fetch wrapper + ApiError
├── api/auth/                      api.ts + queries.ts + mutations.ts
├── api/customer/                  api.ts + queries.ts + mutations.ts
├── api/invoices/                  api.ts + queries.ts + mutations.ts
└── types/quickbooks.ts            Shared frontend types
```

---

## Verifying the flow

1. **Backend boot** — `npm run dev` in `server/`; `curl http://localhost:4000/api/auth/status` → `{"connected":false}`.
2. **OAuth round-trip** — visit `http://localhost:3000`, authorize a sandbox company. In Mongo `db.quickbookstokens.findOne()` shows `accessToken`, `refreshToken`, `companyId`, future `expiresAt`.
3. **Full customer sync** — click **Fetch QuickBooks Contacts**; the sandbox seed customers (Amy's Bird Sanctuary, Bill's Windsurf Shop, …) appear. `db.customers.countDocuments()` should match the toast.
4. **Full invoice sync** — click **Full Sync Invoices**; each row's *Customer* column shows the resolved name (joined server-side).
5. **Delta — no changes** — click **Delta Sync Customers**; toast says `0 new, 0 updated`.
6. **Delta — with a change** — edit a customer in the sandbox QBO UI, click **Delta Sync Customers**; toast `0 new, 1 updated` and the row's `lastUpdated` advances.
7. **Token refresh** — set `expiresAt` to a past date in Mongo (`db.quickbookstokens.updateOne({}, { $set: { expiresAt: new Date(0) }})`) → click any sync; the request still succeeds, a refresh log appears, and a fresh `expiresAt` is written.
8. **Disconnect** — click **Disconnect**; the loading overlay blocks the UI, the token row is deleted, and you're sent back to `/login`.

---

## Troubleshooting

- **`Invalid environment configuration`** at startup → check every `QB_*` value is set in `server/.env`.
- **`OAuth state mismatch`** → cookies were dropped between `/connect` and `/callback`. Don't switch browser/profile mid-flow.
- **`invalid_grant` on refresh** → the refresh token was revoked or expired (Intuit's refresh tokens last ~100 days). Click **Disconnect** → **Login with QuickBooks** again.
- **CORS errors** → ensure `WEB_ORIGIN` in `server/.env` matches the frontend origin.
- **`Mongo connection failed`** → confirm MongoDB is running locally or that `MONGODB_URI` points at a reachable cluster.
- **Redirect URI mismatch on Intuit** → the URI registered in Intuit's dashboard must exactly match `QB_REDIRECT_URI`, including scheme, host, port, and path.

---

## Out of scope

- Multi-tenant / multi-company support (one active connection at a time).
- Webhook-driven sync (sync is button-driven by design).
- Production deployment, HTTPS, prod-grade secret management.
