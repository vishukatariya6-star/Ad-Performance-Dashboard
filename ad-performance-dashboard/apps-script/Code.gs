/*************** CONFIG ***************/
const VERSION = '2.2';
const SHEET_NAME = 'DATA';
const HEADER_ROW = 2;
const DATA_START_ROW = 3;
const FIXED_COLS = 6;                 // Ad ID, Ad Name, Campaign ID, Campaign name, Ad Status (effective), Ad Status (configured)
const DASHBOARD_PASSWORD = '0000';

// Keys sent to the dashboard (all additive; ratios are recomputed in the browser)
const KEYS = ['spend','impressions','reach','clicks','linkClicks','lpv','atc','ic',
              'purchases','value','v','v3','thru','v25','v50','v75','v95','v100','wt'];

// normalized header text -> key  ("Total" and symbols are stripped before matching)
const KEY_MAP = {
  'amountspend':'spend',
  'impressions':'impressions',
  'reach':'reach',
  'clicks':'clicks',
  'linkclicks':'linkClicks',
  'landingpageviews':'lpv',
  'addtocart':'atc',
  'initiatedcheckouts':'ic',
  'purchases':'purchases',
  'purchasesvalue':'value',
  'videoviews':'v',
  'videoviews3s':'v3',
  'videothruplayviews':'thru',
  'videoviewsupto25':'v25',
  'videoviewsupto50':'v50',
  'videoviewsupto75':'v75',
  'videoviewsupto95':'v95',
  'videoviewsupto100':'v100',
  'videoavgwatchtime':'wt'
};

/*************** "TO" DROPDOWN = WEEK END DATE (added to the page automatically) ***************/
const WEEK_END_SCRIPT = String.raw`
<script>
(function(){
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  function endDate(label){
    var m = String(label).match(/^(\d{1,2})[-\/ ]([A-Za-z]{3})[-\/ ](\d{2,4})$/);
    if (!m) return String(label);
    var mon = -1;
    for (var i = 0; i < 12; i++) if (MON[i].toLowerCase() === m[2].toLowerCase()) mon = i;
    if (mon < 0) return String(label);
    var y = +m[3] < 100 ? 2000 + (+m[3]) : +m[3];
    var d = new Date(Date.UTC(y, mon, +m[1] + 6));
    return ('0' + d.getUTCDate()).slice(-2) + '-' + MON[d.getUTCMonth()] + '-' + String(d.getUTCFullYear()).slice(-2);
  }

  var oldSetup = setupFilters;
  setupFilters = function(){
    oldSetup.apply(this, arguments);
    ['fTo','fCmpTo'].forEach(function(id){
      var o = $(id).options;
      for (var i = 0; i < o.length; i++) o[i].textContent = endDate(DATA.weeks[+o[i].value]);
    });
  };

  var oldCompare = computeCompare;
  computeCompare = function(){
    oldCompare.apply(this, arguments);
    if (CMP.on) CMP.label = DATA.weeks[CMP.P0] + ' → ' + endDate(DATA.weeks[CMP.P1]);
  };

  var oldRender = renderAll;
  renderAll = function(){
    oldRender.apply(this, arguments);
    var from = esc(DATA.weeks[W0]), to = esc(DATA.weeks[W1]);
    var oldText = 'period <b>' + from + (W0 === W1 ? '' : ' → ' + to) + '</b>';
    var newText = 'period <b>' + from + ' → ' + esc(endDate(DATA.weeks[W1])) + '</b>';
    $('countInfo').innerHTML = $('countInfo').innerHTML.replace(oldText, newText);
  };
})();
</script>
`;

/*************** WEB APP ***************/
function doGet() {
  let html = HtmlService.createHtmlOutputFromFile('Index').getContent();
  const pos = html.lastIndexOf('</body>');
  html = pos >= 0 ? html.slice(0, pos) + WEEK_END_SCRIPT + html.slice(pos) : html + WEEK_END_SCRIPT;

  return HtmlService.createHtmlOutput(html)
    .setTitle('Dummy Dashboard')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/*************** HELPERS ***************/
function normHeader_(h) {
  return String(h).toLowerCase().replace(/total/g, '').replace(/[^a-z0-9]/g, '');
}

// week header = real Date, "20-Apr-26" style text, or "2026-11-16" style text
function isDateHeader_(h) {
  if (h instanceof Date) return true;
  const s = String(h).trim();
  return /^\d{1,2}[-\/ ][A-Za-z]{3}[-\/ ]\d{2,4}$/.test(s) || /^\d{4}-\d{2}-\d{2}$/.test(s);
}

// week label (week START date): always dd-MMM-yy
function weekLabel_(h, tz) {
  if (h instanceof Date) return Utilities.formatDate(h, tz, 'dd-MMM-yy');
  const s = String(h).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return Utilities.formatDate(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)), 'UTC', 'dd-MMM-yy');
  return s;
}

function num_(v) {
  if (typeof v === 'number') return isFinite(v) ? Math.round(v * 10000) / 10000 : 0;
  if (v === '' || v === null || v === undefined || v instanceof Date) return 0;
  const n = parseFloat(String(v).replace(/[,₹$%\s]/g, ''));
  return isFinite(n) ? Math.round(n * 10000) / 10000 : 0;
}

function sum_(arr) {
  let t = 0;
  for (let i = 0; i < arr.length; i++) t += arr[i] || 0;
  return t;
}

function txt_(v) {
  return (v === null || v === undefined) ? '' : String(v).trim();
}

// IDs: keep long numeric IDs as full digits (no 1.2E+17)
function idStr_(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return isFinite(v) ? v.toFixed(0) : '';
  return String(v).trim();
}

// repeated header rows / total rows inside the data area
function isHeaderLike_(id, name) {
  const a = String(id).toLowerCase(), b = String(name).toLowerCase();
  return a === 'ad id' || b === 'ad name' || a === 'total' || a === 'grand total' || b === 'total' || b === 'grand total';
}

// Static / Video label.
// 1) name says static/carousel/image -> Static   2) name says reel/video/ugc -> Video
// 3) otherwise video metrics in the sheet decide (any video views => Video, else Static)
function detectType_(name, videoTotal) {
  const n = String(name || '').toLowerCase();
  if (/static|carousel|image|photo|\bimg\b/.test(n)) return 'Static';
  if (/reel|video|\bvid\b|ugc/.test(n)) return 'Video';
  return videoTotal > 0 ? 'Video' : 'Static';
}

/*************** MAIN DATA FUNCTION ***************/
function getDashboardData(pw) {
  try {
    if (String(pw || '').trim() !== DASHBOARD_PASSWORD) {
      return { ok: false, error: 'Wrong password' };
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME);
    if (!sh) return { ok: false, error: 'Sheet "' + SHEET_NAME + '" not found' };

    const lastRow = sh.getLastRow();
    const lastCol = sh.getLastColumn();
    if (lastRow < DATA_START_ROW) return { ok: false, error: 'No data found from row ' + DATA_START_ROW };

    const tz = ss.getSpreadsheetTimeZone();
    const headers = sh.getRange(HEADER_ROW, 1, 1, lastCol).getValues()[0];
    const values = sh.getRange(DATA_START_ROW, 1, lastRow - DATA_START_ROW + 1, lastCol).getValues();

    // Walk headers: a non-date header starts a metric block, date headers after it are its weeks.
    // Blank header cells (separator columns between blocks) are skipped.
    const blocks = [];
    let current = null;
    for (let c = FIXED_COLS; c < headers.length; c++) {
      const h = headers[c];
      if (h === '' || h === null) continue;
      if (isDateHeader_(h)) {
        if (current) current.cols.push(c);
      } else {
        const key = KEY_MAP[normHeader_(h)] || null;
        current = { key: key, name: String(h).trim(), cols: [] };
        blocks.push(current);
      }
    }

    const blockByKey = {};
    blocks.forEach(function (b) {
      if (b.key && !blockByKey[b.key]) blockByKey[b.key] = b;
    });

    // Week labels from the first metric block (spend if present)
    const base = blockByKey['spend'] || blocks.find(function (b) { return b.cols.length; });
    if (!base) return { ok: false, error: 'No weekly date columns found in row ' + HEADER_ROW };
    const weeks = base.cols.map(function (c) { return weekLabel_(headers[c], tz); });

    const missing = KEYS.filter(function (k) { return !blockByKey[k]; });

    const iSpend = KEYS.indexOf('spend'), iV = KEYS.indexOf('v'), iV3 = KEYS.indexOf('v3'),
          iThru = KEYS.indexOf('thru'), iWt = KEYS.indexOf('wt');

    // Build one record per Ad ID (duplicate Ad ID rows are merged)
    const byKey = {};
    const list = [];
    let merged = 0, skipped = 0;

    values.forEach(function (r) {
      const id = idStr_(r[0]);
      const name = txt_(r[1]);
      if (id === '' && name === '') return;
      if (isHeaderLike_(id, name)) { skipped++; return; }

      const d = KEYS.map(function (k) {
        const b = blockByKey[k];
        return weeks.map(function (_, i) {
          return (b && b.cols[i] !== undefined) ? num_(r[b.cols[i]]) : 0;
        });
      });
      const rowSpend = sum_(d[iSpend]);
      const cid = idStr_(r[2]);
      const cname = txt_(r[3]);
      const est = txt_(r[4]);   // Ad Status (effective status)
      const cst = txt_(r[5]);   // Ad Status (configured status)
      const key = id !== '' ? id : 'name:' + name;
      const ex = byKey[key];

      if (!ex) {
        const o = { id: id, name: name, cid: cid, cname: cname, est: est, cst: cst, d: d, best: rowSpend };
        byKey[key] = o;
        list.push(o);
      } else {
        merged++;
        // weighted average watch time per week (must run before video views are added)
        for (let w = 0; w < weeks.length; w++) {
          const vA = ex.d[iV][w], vB = d[iV][w], tot = vA + vB;
          ex.d[iWt][w] = tot > 0
            ? Math.round((ex.d[iWt][w] * vA + d[iWt][w] * vB) / tot * 10000) / 10000
            : Math.max(ex.d[iWt][w], d[iWt][w]);
        }
        KEYS.forEach(function (k, i) {
          if (i === iWt) return;
          for (let w = 0; w < weeks.length; w++) {
            ex.d[i][w] = Math.round((ex.d[i][w] + d[i][w]) * 10000) / 10000;
          }
        });
        // name / campaign / status come from the row that spent the most
        if (rowSpend > ex.best) {
          ex.best = rowSpend;
          ex.name = name || ex.name;
          ex.cid = cid || ex.cid;
          ex.cname = cname || ex.cname;
          ex.est = est || ex.est;
          ex.cst = cst || ex.cst;
        }
      }
    });

    const rows = list.map(function (o) {
      const vt = sum_(o.d[iV]) + sum_(o.d[iV3]) + sum_(o.d[iThru]);
      return {
        id: o.id, name: o.name, cid: o.cid, cname: o.cname,
        est: o.est, cst: o.cst,
        type: detectType_(o.name, vt), d: o.d
      };
    });

    return {
      ok: true,
      version: VERSION,
      keys: KEYS,
      weeks: weeks,
      missing: missing,
      rows: rows,
      merged: merged,
      skipped: skipped,
      updated: Utilities.formatDate(new Date(), tz, 'dd-MMM-yyyy HH:mm')
    };
  } catch (e) {
    return { ok: false, error: 'Server error: ' + e.message };
  }
}
