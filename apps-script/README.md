# Connect MapleTrack to Google Sheets

The app talks to a small script that lives inside your Google Sheet. The script runs as **you** (the sheet's owner),
so everyone who signs in to the app with the shared username and password sees the same data. Nobody needs a Google account.

## One-time setup (about 15 minutes)

1. **Create the sheet.** In Google Drive: New → Google Sheets. Name it e.g. "MapleTrack". Leave it empty —
   the script creates the tabs (`Courses`, `Sections`, `Universities`, `Traits`) itself.
2. **Add the script.** In the sheet: Extensions → Apps Script. Delete the sample code, paste the whole of
   [`Code.gs`](./Code.gs), and press Save.
3. **Set the sign-in.** In Apps Script: ⚙ Project Settings → Script properties → Add script property, twice:
   - `USERNAME` = the username you want
   - `PASSWORD` = a long password (not `vishal` — anyone who finds the web address can try to guess it)
4. **Deploy.** Deploy → New deployment → ⚙ type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Deploy, then approve the permission prompt (Advanced → "Go to … (unsafe)" is normal for your own script).
   - Copy the **Web app URL** (ends in `/exec`).
5. **Point the app at it.** Open `src/data/config.js`, paste the URL into `SHEET_URL`, then rebuild/redeploy the site
   (or restart `npm run dev`).
6. **First sign-in.** Open the app from the browser that holds your current data and sign in with the username and
   password from step 3. Because the sheet is empty, the app uploads everything it has. Check the tabs filled in.

After that, anyone signing in from any browser loads the same data from the sheet.

## Changing the script later
Edit it, then Deploy → Manage deployments → ✏ → Version: **New version** → Deploy. The address stays the same.

## Good to know
- Changes save a second or two after you make them. The top bar shows "Saving…" / "Saved".
- If two people edit at the same moment, the last save wins; the other person's app notices and reloads the latest.
- You can edit the `Courses` tab by hand. Keep the header row, keep one course per row, and don't add columns.
  Hand edits show up the next time someone reloads the app. The app rewrites the tabs whenever *it* saves, so make hand edits when nobody has the app open, then reload it.
- The username/password check happens inside the script. The web address itself is public, but without the password it returns nothing.
