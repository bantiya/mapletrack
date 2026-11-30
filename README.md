# MapleTrack

Tracker for Canadian MS (CS / Data Science / AI) applications. React + Vite.
Dashboard, sortable/filterable university list, university detail page with a per-program checklist, add/edit/delete, and a Compare view.
Data lives in a shared Google Sheet via Apps Script (see `apps-script/README.md`); with no sheet URL set it falls back to browser storage.

## Screenshots

**Dashboard** – application pipeline, quick actions and upcoming deadlines

![Dashboard](docs/screenshots/dashboard.png)

**Universities** – sortable, filterable list of programs

![Universities](docs/screenshots/universities.png)

**University detail** – overview, status and application checklist

![University detail](docs/screenshots/university-detail.png)

*Screenshots use the sample seed data.*

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

## Deploy to GitHub Pages (free)

1. Create a **public** GitHub repo and push this folder to the `main` branch.
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` builds and publishes the site (see `.github/workflows/deploy.yml`).
   The URL will be `https://<username>.github.io/<repo-name>/`.

## Where things are

- `src/data/seed.js` – starting data from the spreadsheet (cut-off cells are blank or end with "…")
- `src/data/api.js` – the only file that knows where data is stored
- `src/data/constants.js` – app name and status list
- `src/pages/` – Dashboard, Universities, UniversityDetail, Settings
