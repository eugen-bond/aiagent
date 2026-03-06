# Placifai LeadGen Engine — Dashboard

A Next.js 14 dashboard for the Placifai automated B2B lead generation system.
Connects to Supabase to display companies, jobs, contacts, and allows CSV import.

---

## Pages

| Route | Description |
|-------|-------------|
| `/companies` | All target companies with ICP match status and filters |
| `/jobs` | All scraped job postings, color-coded by priority |
| `/contacts` | Enriched founder/CTO contacts with email and LinkedIn |
| `/import` | Drag-and-drop CSV uploader for bulk company import |

---

## Local Development

### Step 1 — Install Node.js (if you don't have it)

Go to [nodejs.org](https://nodejs.org) → download the **LTS** version → install it.
Confirm it works: open Terminal (Mac) or Command Prompt (Windows) and run:
```
node --version
```
You should see something like `v20.x.x`.

### Step 2 — Get the project files

If you received this as a ZIP: unzip it and open the folder.
If it's on GitHub: run `git clone https://github.com/YOUR_USERNAME/placifai-leadgen.git`

### Step 3 — Install dependencies

Open Terminal inside the project folder and run:
```
npm install
```
Wait for it to finish (1–2 minutes).

### Step 4 — Set up environment variables

Copy the example file:
```
cp .env.local.example .env.local
```
Open `.env.local` in any text editor and fill in your values:
- `NEXT_PUBLIC_SUPABASE_URL` — from Supabase → Settings → API → Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Supabase → Settings → API → anon public key

### Step 5 — Run the development server

```
npm run dev
```

Open your browser and go to: **http://localhost:3000**

You should see the Companies page. If you haven't imported any companies yet, the table will be empty — that's expected.

---

## Deploying to Vercel

### Step 1 — Push code to GitHub

1. Go to [github.com](https://github.com) → click **New repository**
2. Name it `placifai-leadgen` → click **Create repository**
3. Follow the instructions GitHub shows to push your local code. In Terminal:
```
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/placifai-leadgen.git
git push -u origin main
```

### Step 2 — Connect to Vercel

1. Go to [vercel.com](https://vercel.com) → log in with GitHub
2. Click **Add New Project**
3. Find your `placifai-leadgen` repository → click **Import**
4. Framework Preset will auto-detect as **Next.js** — leave it as-is
5. Click **Environment Variables** → add these two variables:
   - Name: `NEXT_PUBLIC_SUPABASE_URL` → Value: your Supabase project URL
   - Name: `NEXT_PUBLIC_SUPABASE_ANON_KEY` → Value: your Supabase anon key
6. Click **Deploy**

Wait about 2 minutes. Vercel will give you a URL like `placifai-leadgen.vercel.app`.

### Step 3 — Add remaining environment variables

After deployment, go to your Vercel project → **Settings** → **Environment Variables** and add:
- `SUPABASE_SERVICE_ROLE_KEY` (for the scraper API routes — add this when you build Phase 3)
- `GEMINI_API_KEY`
- `SLACK_WEBHOOK_URL`
- `SNOV_API_KEY` + `SNOV_USER_ID`

Click **Save** after each. Then go to **Deployments** → click the three dots on your latest deployment → **Redeploy** to pick up the new variables.

---

## CSV Import Format

The `/import` page accepts CSV files with these columns (column names are case-insensitive):

| Column | Required | Example |
|--------|----------|---------|
| `name` | ✅ Yes | CoreFlow AI |
| `domain` | No | coreflow.ai |
| `linkedin_url` | No | https://linkedin.com/company/coreflow |
| `location` | No | San Francisco, CA |
| `employee_count` | No | 12 |
| `funding_stage` | No | Seed |
| `funding_amount_usd` | No | 2500000 |
| `crunchbase_url` | No | https://crunchbase.com/organization/coreflow |

**Notes:**
- If a company with the same `domain` already exists, it will be updated (not duplicated)
- `funding_amount_usd` accepts formats like `2500000`, `$2,500,000`, or `2.5M` — the importer cleans them
- You can export directly from Crunchbase and re-map the column names

---

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Supabase** (`@supabase/supabase-js`)
- **PapaParse** (CSV parsing)

---

## Troubleshooting

**Tables show "Loading…" forever**
→ Check that `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set correctly in `.env.local`

**Import fails with "permission denied"**
→ In Supabase, go to Authentication → Policies → make sure the `companies` table has a policy allowing inserts. For development, you can enable "Row Level Security" → add a policy: `FOR ALL USING (true)`.

**Vercel deployment fails**
→ Check the build logs in Vercel. Most common cause: TypeScript errors. Run `npm run build` locally first to see errors before deploying.

**Changes not showing after redeploy**
→ Clear your browser cache, or open an incognito window.
