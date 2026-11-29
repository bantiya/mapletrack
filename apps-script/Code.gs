/**
 * MapleTrack backend — paste this whole file into the Google Sheet's Apps Script editor
 * (Extensions → Apps Script). See README.md in this folder for the setup steps.
 *
 * The script runs as the sheet's owner, so everyone who knows the app's username and password
 * sees the same data. The username and password are NOT in this file: set them as Script properties
 * (USERNAME and PASSWORD) so they never appear in code.
 */

// Column layouts. Courses are a normal table you can read and edit by hand.
// `docs`, `traits` and `extra` hold JSON text (checklist items, custom trait values, any other fields).
var COURSE_COLUMNS = ['id', 'university', 'course', 'rank', 'status', 'feesCad', 'feesApprox', 'feesNote', 'duration', 'deadline', 'appFee', 'coop', 'link', 'comments', 'englishTest', 'englishMin', 'gre', 'minGpa', 'interested', 'section', 'docs', 'traits', 'extra'];
var SECTION_COLUMNS = ['id', 'name'];
var SCHOOL_COLUMNS = ['name', 'location', 'website', 'notes', 'traits', 'extra'];
var TRAIT_COLUMNS = ['id', 'name', 'scope', 'type', 'options', 'column', 'extra'];

var JSON_COLS = { docs: 1, traits: 1, extra: 1, options: 1 };
var BOOL_COLS = { feesApprox: 1, coop: 1, interested: 1, column: 1 };

// ---------- web app entry points ----------

function doPost(e) {
  var out;
  try {
    out = handle(JSON.parse(e.postData.contents));
  } catch (err) {
    out = { ok: false, error: 'bad_request', message: String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// Opening the address in a browser only shows this health check — no data.
function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, app: 'MapleTrack' })).setMimeType(ContentService.MimeType.JSON);
}

function handle(req) {
  var props = PropertiesService.getScriptProperties();
  var user = props.getProperty('USERNAME');
  var pass = props.getProperty('PASSWORD');
  if (!user || !pass) return { ok: false, error: 'not_configured', message: 'Add USERNAME and PASSWORD under Project Settings → Script properties.' };

  var okUser = safeEqual(String(req.username || '').toLowerCase(), user.toLowerCase());
  var okPass = safeEqual(String(req.password || ''), pass);
  if (!(okUser && okPass)) {
    Utilities.sleep(1500); // slows down password guessing
    return { ok: false, error: 'unauthorized' };
  }

  if (req.action === 'login') return { ok: true };
  if (req.action === 'load') return load();
  if (req.action === 'save') return save(req);
  return { ok: false, error: 'unknown_action' };
}

function safeEqual(a, b) {
  var diff = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

// ---------- load / save ----------

function load() {
  var universities = readTable('Courses', COURSE_COLUMNS).map(toCourse);
  var version = currentVersion();
  return {
    ok: true,
    version: version,
    // A sheet nobody has saved to yet (and with no hand-entered courses) counts as empty: the app then uploads its own data.
    initialized: version > 0 || universities.length > 0,
    data: {
      universities: universities,
      sections: readTable('Sections', SECTION_COLUMNS).map(function (r) { return { id: str(r.id), name: str(r.name) }; }),
      schoolInfo: toSchoolInfo(readTable('Universities', SCHOOL_COLUMNS)),
      traits: readTable('Traits', TRAIT_COLUMNS).map(toTrait)
    }
  };
}

function save(req) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var version = currentVersion();
    if (Number(req.baseVersion) !== version) return { ok: false, error: 'conflict', version: version };
    var d = req.data || {};

    writeTable('Courses', COURSE_COLUMNS, (d.universities || []).map(fromCourse));
    writeTable('Sections', SECTION_COLUMNS, (d.sections || []).map(function (s) { return [str(s.id), str(s.name)]; }));
    writeTable('Universities', SCHOOL_COLUMNS, fromSchoolInfo(d.schoolInfo || {}));
    writeTable('Traits', TRAIT_COLUMNS, (d.traits || []).map(fromTrait));

    PropertiesService.getScriptProperties().setProperty('VERSION', String(version + 1));
    SpreadsheetApp.flush();
    return { ok: true, version: version + 1 };
  } finally {
    lock.releaseLock();
  }
}

function currentVersion() {
  return Number(PropertiesService.getScriptProperties().getProperty('VERSION') || 0);
}

// ---------- sheet helpers ----------

function getSheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

// Reads a tab into objects keyed by its header row, so you can reorder columns by hand.
function readTable(name, columns) {
  var sh = getSheet(name);
  var lastRow = sh.getLastRow();
  var lastCol = sh.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var header = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  var values = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
  var rows = [];
  values.forEach(function (row) {
    if (!row.some(function (c) { return c !== '' && c !== null; })) return;
    var o = {};
    header.forEach(function (h, i) { if (h) o[h] = row[i]; });
    rows.push(o);
  });
  return rows;
}

// Rewrites a whole tab: header + rows, all as plain text so Sheets never turns "2027-01-15" into a date.
function writeTable(name, columns, rows) {
  var sh = getSheet(name);
  sh.clearContents();
  var all = [columns].concat(rows);
  var range = sh.getRange(1, 1, all.length, columns.length);
  range.setNumberFormat('@');
  range.setValues(all);
  sh.getRange(1, 1, 1, columns.length).setFontWeight('bold');
  sh.setFrozenRows(1);
}

// ---------- converting between app objects and sheet rows ----------

function str(v) {
  if (v === undefined || v === null) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v);
}
function bool(v) {
  return v === true || String(v).toLowerCase() === 'true';
}
function parseJson(v) {
  if (v === '' || v === undefined || v === null) return undefined;
  try {
    return JSON.parse(v);
  } catch (e) {
    return undefined;
  }
}
function cellOut(col, v) {
  if (v === undefined || v === null) return '';
  if (JSON_COLS[col]) return JSON.stringify(v);
  if (BOOL_COLS[col]) return v ? 'TRUE' : 'FALSE';
  return String(v);
}
function extraOf(obj, columns) {
  var known = {};
  columns.forEach(function (c) { known[c] = 1; });
  var extra = {};
  Object.keys(obj).forEach(function (k) { if (!known[k]) extra[k] = obj[k]; });
  return Object.keys(extra).length ? JSON.stringify(extra) : '';
}

function toCourse(row) {
  var c = {};
  COURSE_COLUMNS.forEach(function (col) {
    if (col === 'extra') return;
    var v = row[col];
    if (BOOL_COLS[col]) c[col] = bool(v);
    else if (col === 'feesCad') c[col] = v === '' || v === undefined || isNaN(Number(v)) ? null : Number(v);
    else if (JSON_COLS[col]) {
      var j = parseJson(v);
      if (j !== undefined) c[col] = j; // left out when empty: the app then uses its default checklist
    } else c[col] = str(v);
  });
  var extra = parseJson(row.extra);
  if (extra) Object.keys(extra).forEach(function (k) { if (!(k in c)) c[k] = extra[k]; });
  return c;
}
function fromCourse(c) {
  return COURSE_COLUMNS.map(function (col) { return col === 'extra' ? extraOf(c, COURSE_COLUMNS) : cellOut(col, c[col]); });
}

function toSchoolInfo(rows) {
  var info = {};
  rows.forEach(function (r) {
    var name = str(r.name);
    if (!name) return;
    var o = { location: str(r.location), website: str(r.website), notes: str(r.notes) };
    var t = parseJson(r.traits);
    if (t) o.traits = t;
    var extra = parseJson(r.extra);
    if (extra) Object.keys(extra).forEach(function (k) { if (!(k in o)) o[k] = extra[k]; });
    info[name] = o;
  });
  return info;
}
function fromSchoolInfo(info) {
  return Object.keys(info).map(function (name) {
    var o = info[name] || {};
    return SCHOOL_COLUMNS.map(function (col) {
      if (col === 'name') return name;
      if (col === 'extra') return extraOf(o, SCHOOL_COLUMNS);
      return cellOut(col, o[col]);
    });
  });
}

function toTrait(r) {
  var t = { id: str(r.id), name: str(r.name), scope: str(r.scope), type: str(r.type), options: parseJson(r.options) || [], column: bool(r.column) };
  var extra = parseJson(r.extra);
  if (extra) Object.keys(extra).forEach(function (k) { if (!(k in t)) t[k] = extra[k]; });
  return t;
}
function fromTrait(t) {
  return TRAIT_COLUMNS.map(function (col) { return col === 'extra' ? extraOf(t, TRAIT_COLUMNS) : cellOut(col, t[col]); });
}
