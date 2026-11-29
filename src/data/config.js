// Google Apps Script "Web app URL" for the shared Google Sheet (see apps-script/README.md).
// The address itself is not secret: the script only answers requests that include the username and password
// you set in its Script properties, and those are not stored in this app.
// Set it to '' to keep everything in this browser only (with the dummy local login).
export const SHEET_URL =
  import.meta.env.VITE_SHEET_URL || 'https://script.google.com/macros/s/AKfycbxVWfRBSyGaaBxN9xNN7TCpVOeU4mK4oQsJyl-99nZkVidO19x7hKifSkt_TLh1czvq/exec'
