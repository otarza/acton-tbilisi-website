/**
 * Acton Tbilisi website → Google Sheets bridge (staff view) and email sender.
 *
 * The website saves every form in its own database (Cloudflare D1) first and then calls this script to copy the
 * row into this Sheet, where staff follow up (Status, Notes). It also sends the staff alert emails (the list is the
 * website's STAFF_EMAILS secret) and the newsletter confirmation email.
 *
 * SETUP (10 minutes, free, no billing account) — full steps: docs/BACKEND.md
 *  1. Create a Google Sheet (e.g. "Acton website – forms") in the school's Google account.
 *  2. Extensions → Apps Script. Replace the code with this file. Save.
 *  3. Choose `setup` and press Run ▶ (authorise when asked). It creates the tabs, a random SECRET
 *     (Project Settings → Script properties; shown in the execution log) and the nightly clean-up.
 *     Optional script property: RETENTION_MONTHS (months to keep requests, default 12).
 *  4. Deploy → New deployment → type "Web app" → Execute as: Me → Who has access: Anyone → Deploy.
 *  5. In Cloudflare: SHEETS_WEBHOOK_URL = the Web app URL, SHEETS_WEBHOOK_SECRET = the SECRET.
 *
 * Tabs are created on first use. Columns are matched by their header, so staff may add or move columns;
 * do not rename the existing headers.
 * After changing this file: Deploy → Manage deployments → edit → Version: New version → Deploy (the URL stays the same).
 */

var LEAD_HEADERS = ['Received', 'Parent name', 'Phone', 'Child age', 'Preferred time', 'Form', 'Page', 'Status', 'Notes', 'ID', 'Language'];
var CLUB_HEADERS = ['Received', 'Parent name', 'Phone', 'Child age', 'School', 'Clubs', 'Club count', 'Page', 'Status', 'Notes', 'ID', 'Language'];

/** Which version of the site the form was filled in on (the website sends 'ka' or 'en'). */
function languageName(lang) { return lang === 'en' ? 'English' : 'ქართული'; }
var SUB_HEADERS = ['Received', 'Email', 'Page', 'Status', 'Unsubscribe link'];

function doPost(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'bad-json' }); }
  var props = PropertiesService.getScriptProperties();
  if (!data || data.secret !== props.getProperty('SECRET')) return out({ ok: false, error: 'forbidden' });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (data.type === 'lead') return out(addLead(data));
    if (data.type === 'club') return out(addClubSignup(data));
    if (data.type === 'notify-email') return out(notifyStaff(data));
    if (data.type === 'subscribe') return out(addSubscriber(data));
    if (data.type === 'unsubscribe') return out(unsubscribe(data));
    if (data.type === 'confirm-email') return out(sendConfirmEmail(data));
    // Older site versions (votes and feedback now live in the website's database).
    if (data.type === 'vote') return out(addVote(data));
    if (data.type === 'tally') return out(tally(data));
    if (data.type === 'feedback') return out(addFeedback(data));
    return out({ ok: false, error: 'unknown-type' });
  } finally {
    lock.releaseLock();
  }
}

function addLead(d) {
  var sh = tab('Leads', LEAD_HEADERS);
  var dup = d.id ? idRow(sh, d.id) : 0; // a retry of a row that already arrived
  if (dup) return { ok: true, duplicate: true, url: rowUrl(sh, dup) };
  appendByHeader(sh, {
    'Received': d.received ? new Date(d.received) : new Date(), 'Parent name': d.name, 'Phone': d.phone, 'Child age': d.childAge,
    'Preferred time': d.preferredTime, 'Form': d.source, 'Page': d.page, 'Status': 'new', 'Notes': '', 'ID': d.id || '', 'Language': languageName(d.lang)
  });
  return { ok: true, url: rowUrl(sh, sh.getLastRow()) };
}

function addClubSignup(d) {
  var sh = tab('Club signups', CLUB_HEADERS);
  var dup = d.id ? idRow(sh, d.id) : 0;
  if (dup) return { ok: true, duplicate: true, url: rowUrl(sh, dup) };
  var school = d.school === 'other' ? 'სხვა სკოლა' : 'ექტონის აკადემია';
  appendByHeader(sh, {
    'Received': d.received ? new Date(d.received) : new Date(), 'Parent name': d.name, 'Phone': d.phone, 'Child age': d.childAge,
    'School': school, 'Clubs': d.clubs, 'Club count': d.clubCount, 'Page': d.page, 'Status': 'new', 'Notes': '', 'ID': d.id || '', 'Language': languageName(d.lang)
  });
  return { ok: true, url: rowUrl(sh, sh.getLastRow()) };
}

/**
 * Staff email for a new request. The website sends the recipients (its STAFF_EMAILS secret), subject and text,
 * and retries if this fails. Each recipient counts toward the MailApp daily quota.
 */
function notifyStaff(d) {
  var to = (d.to || []).filter(function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }).slice(0, 20);
  if (!to.length || !d.subject) return { ok: false, error: 'invalid' };
  MailApp.sendEmail({ to: to.join(','), subject: String(d.subject), body: String(d.body || '') + '\n\nცხრილი: ' + SpreadsheetApp.getActive().getUrl(), name: 'ექტონის აკადემიის საიტი' });
  return { ok: true };
}

/** A confirmed newsletter address (double opt-in done on the website). */
function addSubscriber(d) {
  var sh = tab('Subscribers', SUB_HEADERS);
  var row = findRow(sh, 'Email', d.email);
  if (row) {
    setByHeader(sh, row, { 'Status': 'subscribed', 'Unsubscribe link': d.unsubscribeUrl || '' });
    return { ok: true, duplicate: true };
  }
  appendByHeader(sh, { 'Received': new Date(), 'Email': d.email, 'Page': d.page, 'Status': 'subscribed', 'Unsubscribe link': d.unsubscribeUrl || '' });
  return { ok: true };
}

function unsubscribe(d) {
  var sh = tab('Subscribers', SUB_HEADERS);
  var row = findRow(sh, 'Email', d.email);
  if (row) setByHeader(sh, row, { 'Status': 'unsubscribed', 'Unsubscribe link': '' });
  return { ok: true };
}

/** Double opt-in: the website asks us to send the confirmation link (MailApp, from the school's account). */
function sendConfirmEmail(d) {
  if (!d.email || !d.confirmUrl) return { ok: false, error: 'invalid' };
  if (d.lang === 'en') {
    MailApp.sendEmail({
      to: d.email,
      subject: 'Confirm your subscription · Acton Academy',
      body: 'Hello!\n\nSomeone (hopefully you) signed this address up for the Acton Academy weekly email.\n' +
        'To confirm, open this link:\n' + d.confirmUrl + '\n\n' +
        "If it wasn't you, just delete this email: the address will be removed automatically within 7 days.\n\nActon Academy · Saburtalo",
      name: 'Acton Academy'
    });
    return { ok: true };
  }
  MailApp.sendEmail({
    to: d.email,
    subject: 'დაადასტურეთ გამოწერა · ექტონის აკადემია',
    body: 'გამარჯობა!\n\nვიღაცამ (იმედია, თქვენ) ეს მისამართი ჩაწერა ექტონის აკადემიის ყოველკვირეულ წერილზე.\n' +
      'დასადასტურებლად გახსენით ბმული:\n' + d.confirmUrl + '\n\n' +
      'თუ ეს თქვენ არ ყოფილხართ, უბრალოდ წაშალეთ ეს წერილი: მისამართი 7 დღეში თავისით წაიშლება.\n\nექტონის აკადემია · საბურთალო',
    name: 'ექტონის აკადემია'
  });
  return { ok: true };
}

/** Nightly: delete requests older than RETENTION_MONTHS (default 12), the same rule as the website's database. */
function purgeOld() {
  var months = Number(PropertiesService.getScriptProperties().getProperty('RETENTION_MONTHS') || 12);
  var cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - months);
  ['Leads', 'Club signups'].forEach(function (name) {
    var sh = SpreadsheetApp.getActive().getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return;
    var values = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (var i = values.length - 1; i >= 0; i--) {
      var when = values[i][0];
      if (when instanceof Date && when < cutoff) sh.deleteRow(i + 2);
    }
  });
}

/** Run once from the editor: creates the tabs, a random SECRET (if none yet) and the nightly clean-up. */
function setup() {
  tab('Leads', LEAD_HEADERS);
  tab('Club signups', CLUB_HEADERS);
  tab('Subscribers', SUB_HEADERS);
  var first = SpreadsheetApp.getActive().getSheetByName('Sheet1') || SpreadsheetApp.getActive().getSheetByName('ფურცელი1');
  if (first && first.getLastRow() === 0 && SpreadsheetApp.getActive().getSheets().length > 1) SpreadsheetApp.getActive().deleteSheet(first);
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''));
  installTriggers();
  Logger.log('SECRET (put it in Cloudflare as SHEETS_WEBHOOK_SECRET): ' + props.getProperty('SECRET'));
}

/** Turns on the nightly purgeOld (also run by setup). */
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'purgeOld') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('purgeOld').timeBased().everyDays(1).atHour(3).create();
}

// ---- Older site versions ----
function addVote(d) {
  tab('Votes', ['Received', 'Question №', 'Option index']).appendRow([new Date(), Number(d.question), Number(d.option)]);
  return { ok: true };
}

function tally(d) {
  var sh = tab('Votes', ['Received', 'Question №', 'Option index']);
  var counts = [0, 0, 0, 0];
  var last = sh.getLastRow();
  if (last > 1) {
    var rows = sh.getRange(2, 2, last - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (Number(rows[i][0]) === Number(d.question)) counts[Number(rows[i][1])] = (counts[Number(rows[i][1])] || 0) + 1;
    }
  }
  return { ok: true, counts: counts };
}

function addFeedback(d) {
  tab('Article feedback', ['Received', 'Article', 'Helpful']).appendRow([new Date(), d.article, d.helpful]);
  return { ok: true };
}

// ---- Helpers ----
function tab(name, header) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(header);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, header.length).setFontWeight('bold');
  }
  // Add any header that an older version of this script did not create (e.g. "ID"), at the end.
  var have = headers(sh);
  header.forEach(function (h) {
    if (have.indexOf(h) === -1) {
      sh.getRange(1, have.length + 1).setValue(h).setFontWeight('bold');
      have.push(h);
    }
  });
  return sh;
}

function headers(sh) {
  var n = sh.getLastColumn();
  return n ? sh.getRange(1, 1, 1, n).getValues()[0].map(String) : [];
}

function appendByHeader(sh, obj) {
  var h = headers(sh);
  sh.appendRow(h.map(function (name) { return obj.hasOwnProperty(name) && obj[name] != null ? obj[name] : ''; }));
}

function setByHeader(sh, row, obj) {
  var h = headers(sh);
  Object.keys(obj).forEach(function (name) {
    var col = h.indexOf(name);
    if (col !== -1) sh.getRange(row, col + 1).setValue(obj[name]);
  });
}

/** Row number (1-based) whose column `name` equals `value` (case-insensitive), or 0. */
function findRow(sh, name, value) {
  var col = headers(sh).indexOf(name);
  var last = sh.getLastRow();
  if (col === -1 || last < 2) return 0;
  var values = sh.getRange(2, col + 1, last - 1, 1).getValues();
  var v = String(value).toLowerCase();
  for (var i = 0; i < values.length; i++) if (String(values[i][0]).toLowerCase() === v) return i + 2;
  return 0;
}

/** Row number of this ID among the last 200 rows, or 0 (retries never create a second row). */
function idRow(sh, id) {
  var col = headers(sh).indexOf('ID');
  var last = sh.getLastRow();
  if (col === -1 || last < 2) return 0;
  var start = Math.max(2, last - 199);
  var values = sh.getRange(start, col + 1, last - start + 1, 1).getValues();
  for (var i = 0; i < values.length; i++) if (String(values[i][0]) === String(id)) return start + i;
  return 0;
}

/** A link that opens this tab with the row selected (used by the Telegram button). */
function rowUrl(sh, row) {
  return SpreadsheetApp.getActive().getUrl().replace(/\/edit.*$/, '') + '/edit#gid=' + sh.getSheetId() + '&range=' + row + ':' + row;
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
