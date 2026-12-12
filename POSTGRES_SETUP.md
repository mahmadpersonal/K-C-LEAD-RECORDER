# Connect the database — 3 steps, no keys to copy

The app works in Local mode (browser storage) until you do this. Once the
database is created, everyone using the deployed app sees the same leads.

## Step 1 — Upload to GitHub, import in Vercel, Deploy

1. Create a new repository on GitHub (e.g. `kiln-code-leads`).
2. Upload all files in this folder to that repository.
3. Go to [vercel.com/new](https://vercel.com/new) → **Import Project** → select your GitHub repository.
4. Leave all settings as default and click **Deploy**.

## Step 2 — Create the database in Vercel (free tier)

1. In Vercel, open your project.
2. Go to **Storage** → **Create Database** → **Postgres** → **Create**.
3. That's it — Vercel adds the connection (`POSTGRES_URL`) to your project
   automatically. You do **not** need to copy or paste any keys.

## Step 3 — Redeploy and test

1. Vercel redeploys automatically after the database is created. If it
   doesn't, go to **Deployments** and click **Redeploy** on the latest one.
2. Open your app and enter PIN `1122`.
3. The badge at the top should say **“Connected: Database”**.
4. Add a test lead — it is now saved in the database, not just your browser.

## Troubleshooting

- **Badge says “Local mode — database not connected yet”**: the database
  wasn't created yet, or the app needs a redeploy after creating it.
  Create the database in Step 2, then Redeploy.
- **Leads disappear after clearing browser data in Local mode**: that's
  expected — Local mode stores data only in that browser. Connect the
  database (above) to share and keep leads, and use Export CSV as a backup.
