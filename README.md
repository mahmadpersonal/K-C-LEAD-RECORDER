# Kiln & Code — Client Leads

A simple, clean client lead tracker for **Kiln & Code — Business Solutions & Automation Agency**.

No build step, no account. Open it, enter the PIN, and start adding leads in a table.

## Data storage — Database mode vs Local mode

There are two modes. The app picks Database mode automatically when it is configured, and falls back to Local mode otherwise — it never crashes if the database is not set up yet.

- **Database mode (recommended)** — Leads are saved in a free Vercel Postgres database, automatically, on every add / edit / delete. Everyone using the deployed app sees the same leads. The badge at the top says **“Connected: Database”**. Setup is 1 click in Vercel: follow **[POSTGRES_SETUP.md](POSTGRES_SETUP.md)**. You do **not** need to copy any keys — Vercel adds the connection automatically when you create the database.
- **Local mode (fallback)** — If the database is not configured, data is stored in the browser's **localStorage** (`kiln-code-leads-v1`) on the device/browser you use it in. The badge says **“Local mode — database not connected yet”**. Leads do **not** sync between browsers/devices, and clearing browser data deletes them — keep a CSV/JSON backup. To move leads to another device, use **Export CSV** (or JSON) and **Import CSV** there. Exported CSV opens directly in Google Sheets: File → Import, or just open the file.

See `POSTGRES_SETUP.md` for the 3 steps and troubleshooting (badge still says Local mode = database wasn't created yet, or a redeploy is needed).

## Features

- **PIN lock screen** — PIN is `1122`. Unlock is remembered only for the current browser tab/session. Use the **Lock** button to re-lock.
- **Lead table** — Client Name, Company, Email, Phone, Service Pitched, Lead Type (Cold / Warm / Hot), Status (New Lead / Pitched / Follow-up / Won / Lost), Date Pitched, Notes.
- **Add / Edit / Delete** — Add Lead opens a form; Edit pre-fills it; Delete asks for confirmation first.
- **Search & filters** — Search by name, company, email, service or notes; filter by Status and Lead Type.
- **Stats at a glance** — Total, New, Pitched, Follow-up, Won, Lost.
- **Export CSV** — Opens directly in Google Sheets / Excel. **Export JSON** for a full backup.
- **Import CSV** — Import leads from a CSV with the same columns as the export.
- **Sample leads** — 3 realistic sample leads are shown the first time only, clearly marked “Sample”. Use **Clear Samples** to remove them.
- **Responsive** — Works on desktop and mobile.
- Brand-matched dark theme from the Kiln & Code logo: black `#050505` / `#0A0A0A`, white `#FFFFFF`, silver `#C7C9CC`, orange gradient `#FF8A00` → `#FF5E00`, accent `#F97316`.

## PIN

```
1122
```

> This is a simple shared PIN, not secure authentication. Anyone who knows the PIN can open the app. Do not store highly sensitive data here.

## How to use

1. Open the app and enter PIN `1122`.
2. Click **+ Add Lead** and fill in Client Name, Company and Status (required), plus any other details.
3. Use the search box and the Status / Lead Type filters to find leads.
4. Click **Edit** or **Delete** on any row.
5. Click **Export CSV** regularly to back up your leads or open them in Google Sheets.

## Deploy to Vercel (one click)

### Option A — Deploy button

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=YOUR_GITHUB_REPO_URL)

Replace `YOUR_GITHUB_REPO_URL` with your GitHub repository URL (for example `https://github.com/your-username/kiln-code-leads`), then click the button above.

### Option B — Upload to GitHub, then import in Vercel

1. Create a new repository on GitHub (e.g. `kiln-code-leads`).
2. Upload all files in this folder to that repository (`index.html`, `styles.css`, `app.js`, `api/leads.js`, `vercel.json`, `package.json`, `README.md`, `POSTGRES_SETUP.md`, `.env.example`, and the `public/` folder with `logo.png`). Do **not** upload a real `.env` file.
3. Go to [vercel.com/new](https://vercel.com/new) → **Import Project** → select your GitHub repository.
4. Leave all settings as default (no build command, no framework preset) and click **Deploy**. Vercel will install the `@vercel/postgres` dependency from `package.json` and deploy the `/api/leads` serverless function automatically.

Your live URL will look like `https://kiln-code-leads.vercel.app`.

### After deploying — connect the database (free, 1 click)

Follow **[POSTGRES_SETUP.md](POSTGRES_SETUP.md)**: in Vercel go to **Storage → Create Database → Postgres → Create**, then redeploy if needed. No keys to copy — Vercel adds them automatically. Until then the app works in Local mode.

## Run locally

Just open `index.html` in a browser, or serve the folder with any static server, for example:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Locally, `/api/leads` is not running, so the app uses Local mode (localStorage). To test Database mode locally, use `vercel dev` with a `.env.local` file containing `POSTGRES_URL` (never commit it).

## Files

```
index.html        — App page (links styles.css and app.js)
styles.css        — Brand styling (dark / orange)
app.js            — PIN lock, table, filters, database API + localStorage fallback, CSV/JSON import & export
api/leads.js      — Vercel Serverless Function: Vercel Postgres read/insert/update/delete (GET/POST/PUT/DELETE)
vercel.json       — Vercel config (cleanUrls; /api/* runs as serverless functions)
package.json      — Metadata + @vercel/postgres dependency
.env.example      — Placeholder only (no real values — Vercel adds POSTGRES_URL automatically)
POSTGRES_SETUP.md — 3-step database setup for a non-technical user
README.md         — This file
public/logo.png   — Kiln & Code logo (also in assets/logo.png)
assets/logo.png   — Kiln & Code logo (copy)
```
