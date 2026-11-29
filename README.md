# MapleTrack

Tracker for Canadian MS (CS / Data Science / AI) applications. React + Vite.
Step 1 (this version): Dashboard, sortable/filterable university list, university detail page, add/edit/delete.
Data is stored in the browser for now (`src/data/api.js`) — Step 2 swaps this for Google Sheets.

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
