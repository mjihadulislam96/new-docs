/**
 * Mondays Cafe order desk, server side. Lives inside a Google Sheet.
 * Run setup() once, then Deploy > New deployment > Web app.
 *
 *
 * The web page may call any function here whose name does not end in "_".
 * Those functions must never return the PIN or any order data by themselves:
 * all data goes through api(), which checks the sign-in first.
 */

const TZ = 'Asia/Manila';
const DAYS_IN_APP = 45;
const STATUSES = ['New', 'Preparing', 'Ready', 'Done', 'Cancelled'];
const TYPES = ['Dine-in', 'Takeout', 'Delivery'];
const METHODS = ['Cash', 'GCash', 'Maya', 'Card'];
const DISCOUNTS = { none: '', senior: 'Senior/PWD 20%', pct10: '10%', custom: 'Amount' };

const ORDER_COLS = ['Date', 'Time', 'Order no', 'Type', 'Table/ref', 'Customer', 'Phone', 'Items', 'Dishes',
  'Subtotal', 'Discount type', 'Discount', 'Delivery fee', 'Total', 'Paid', 'Method', 'Cash received', 'Change',
  'Status', 'Staff', 'Kitchen note', 'Cost', 'Order ID', 'Items data', 'Timestamp', 'Updated'];
const ITEM_COLS = ['Date', 'Order no', 'Dish', 'Category', 'Qty', 'Price', 'Amount', 'Status', 'Order ID'];
const MENU_COLS = ['Dish', 'Category', 'Price', 'Cost', 'Note', 'Sold out', 'Dish ID'];
const SETTINGS = [
  ['PIN', ''],
  ['Cafe name', 'Mondays Cafe'],
  ['Currency', '₱'],
  ['Address', 'Bakakeng Central, Baguio City'],
  ['Receipt message', "The only Monday you'll look forward to!"],
  ['Staff names', '']
];
const FIRST_MENU = [
  ['Chicken Biryani', 'Food', 210, '', ''],
  ['Beef Biryani', 'Food', 270, '', ''],
  ['Animal Fries', 'Food', 169, '', '500 g'],
  ['Falafel', 'Food', 149, '', ''],
  ['Hot Americano', 'Coffee', 99, '', '12 oz'],
  ['Iced Americano', 'Coffee', 95, '', '16 oz'],
  ['Hot Cafe Latte', 'Coffee', 105, '', '12 oz'],
  ['Iced Cafe Latte', 'Coffee', 99, '', '16 oz'],
  ['Hot Spanish Latte', 'Coffee', 109, '', '12 oz · must-try'],
  ['Iced Spanish Latte', 'Coffee', 105, '', '16 oz · must-try'],
  ['Hot Cappuccino', 'Coffee', 109, '', '12 oz'],
  ['Iced Cappuccino', 'Coffee', 105, '', '16 oz'],
  ['Hot Mocha', 'Coffee', 109, '', '12 oz'],
  ['Iced Mocha', 'Coffee', 105, '', '16 oz'],
  ['Hot White Mocha', 'Coffee', 109, '', '12 oz'],
  ['Iced White Mocha', 'Coffee', 105, '', '16 oz'],
  ['Hot Ube Latte', 'Coffee', 119, '', '12 oz'],
  ['Iced Ube Latte', 'Coffee', 109, '', '16 oz'],
  ['Hot Dirty Matcha', 'Coffee', 119, '', '12 oz · must-try'],
  ['Iced Dirty Matcha', 'Coffee', 109, '', '16 oz · must-try'],
  ['Hot Caramel Macchiato', 'Coffee', 119, '', '12 oz · must-try'],
  ['Iced Caramel Macchiato', 'Coffee', 109, '', '16 oz · must-try'],
  ['Hot Biscoff Latte', 'Coffee', 119, '', '12 oz · must-try'],
  ['Iced Biscoff Latte', 'Coffee', 109, '', '16 oz · must-try'],
  ['Hot Ube', 'Non-Coffee', 115, '', '12 oz · must-try'],
  ['Iced Ube', 'Non-Coffee', 105, '', '16 oz · must-try'],
  ['Iced Strawberry', 'Non-Coffee', 105, '', '16 oz'],
  ['Iced Blueberry', 'Non-Coffee', 105, '', '16 oz'],
  ['Hot Matcha', 'Non-Coffee', 115, '', '12 oz · must-try'],
  ['Iced Matcha', 'Non-Coffee', 105, '', '16 oz · must-try'],
  ['Hot Choco', 'Non-Coffee', 115, '', '12 oz'],
  ['Iced Choco', 'Non-Coffee', 105, '', '16 oz'],
  ['Hot White Choco', 'Non-Coffee', 115, '', '12 oz'],
  ['Iced White Choco', 'Non-Coffee', 105, '', '16 oz'],
  ['Hot Chai Tea', 'Non-Coffee', 119, '', '12 oz · must-try'],
  ['Iced Chai Tea', 'Non-Coffee', 109, '', '16 oz · must-try'],
  ['Hot Pink Drink', 'Non-Coffee', 110, '', '12 oz'],
  ['Iced Pink Drink', 'Non-Coffee', 105, '', '16 oz'],
  ['Affogato', 'Non-Coffee', 99, '', 'with ice cream'],
  ['Strawberry Milkshake', 'Refreshers', 105, '', ''],
  ['Banana Milkshake', 'Refreshers', 105, '', ''],
  ['Mango Milkshake', 'Refreshers', 105, '', 'Must-try'],
  ['Blue Lemonade', 'Refreshers', 50, '', ''],
  ['Red Lemonade', 'Refreshers', 50, '', ''],
  ['Iced Lemon Tea', 'Refreshers', 55, '', ''],
  ['Passion Fruit Tea', 'Refreshers', 55, '', 'Must-try'],
  ['Root Beer Float', 'Refreshers', 65, '', 'Must-try'],
  ['Soft Drinks', 'Refreshers', 60, '', ''],
  ['Basbousa', 'Sweets', 85, '', 'New'],
  ['Choco Mallows Donut', 'Donuts', 70, '', ''],
  ['Choco Nuts Donut', 'Donuts', 70, '', ''],
  ['Choco Caramel Donut', 'Donuts', 75, '', ''],
  ['Biscoff Crunch Donut', 'Donuts', 79, '', 'Must-try'],
  ['Yema Cheese Donut', 'Donuts', 79, '', ''],
  ['Strawberry Waffle', 'Waffles', 70, '', ''],
  ['Blueberry Waffle', 'Waffles', 70, '', ''],
  ['Cookies & Cream Waffle', 'Waffles', 80, '', 'Must-try'],
  ['Biscoff Crunch Waffle', 'Waffles', 90, '', '']
];

/* ---------------- run by the owner ---------------- */

/** Creates the tabs. Safe to run again: it never clears a tab that exists. */
function setup() {
  let ss = book_(), madeNew = false;
  if (!ss) { /* a project that is not attached to a Sheet makes its own, once */
    ss = SpreadsheetApp.create('Mondays Cafe');
    PropertiesService.getScriptProperties().setProperty('sheetId', ss.getId());
    madeNew = true;
  }
  book_cache_ = ss;
  const blank = madeNew ? ss.getSheets()[0] : null;
  [['Orders', ORDER_COLS], ['Items sold', ITEM_COLS], ['Menu', MENU_COLS], ['Settings', ['Setting', 'Value']]].forEach(function (t) {
    const sh = ss.getSheetByName(t[0]);
    if (sh && sh.getRange(1, 1, 1, t[1].length).getValues()[0].join('|') !== t[1].join('|')) {
      throw new Error('This Sheet already has a different tab called "' + t[0] + '". Rename that tab, or use a new blank Sheet, then run setup again.');
    }
  });

  let sh = makeTab_(ss, 'Orders', ORDER_COLS);
  if (sh) sh.hideColumns(23, 4);
  sh = makeTab_(ss, 'Items sold', ITEM_COLS);
  if (sh) sh.hideColumns(9, 1);

  sh = makeTab_(ss, 'Menu', MENU_COLS);
  if (sh) {
    sh.getRange(2, 6, 200, 1).insertCheckboxes();
    sh.getRange(2, 1, FIRST_MENU.length, 7).setValues(FIRST_MENU.map(function (r) { return r.concat([false, newId_()]); }));
    sh.hideColumns(7, 1);
  }

  sh = makeTab_(ss, 'Settings', ['Setting', 'Value']);
  if (sh) {
    const pin = String(parseInt(Utilities.getUuid().slice(0, 8), 16) % 900000 + 100000);
    sh.getRange(2, 1, SETTINGS.length, 2).setValues(SETTINGS.map(function (r) { return [r[0], text_(r[0] === 'PIN' ? pin : r[1])]; }));
    sh.setColumnWidth(1, 160).setColumnWidth(2, 340);
  }

  if (!ss.getSheetByName('Summary')) {
    sh = ss.insertSheet('Summary');
    const q = function (range, query) { return '=IFERROR(QUERY(' + range + ',"' + query + '",0),"No sales yet")'; };
    sh.getRange('A1').setValue('Sales by day');
    sh.getRange('F1').setValue('Best sellers');
    sh.getRange('J1').setValue('How people paid');
    sh.getRange('A2').setFormula(q('Orders!A2:Z', "select A, count(N), sum(N), sum(L) where A is not null and S <> 'Cancelled' group by A order by A desc label A 'Date', count(N) 'Orders', sum(N) 'Sales', sum(L) 'Discounts'"));
    sh.getRange('F2').setFormula(q("'Items sold'!A2:I", "select C, sum(E), sum(G) where C is not null and H <> 'Cancelled' group by C order by sum(E) desc label C 'Dish', sum(E) 'Sold', sum(G) 'Amount'"));
    sh.getRange('J2').setFormula(q('Orders!A2:Z', "select P, count(N), sum(N) where O = 'Yes' and S <> 'Cancelled' group by P order by sum(N) desc label P 'Method', count(N) 'Orders', sum(N) 'Amount'"));
    sh.getRange('A1:L2').setFontWeight('bold');
    sh.setFrozenRows(2);
  }
  if (blank) ss.deleteSheet(blank);
  secret_();
  changed_();
  CacheService.getScriptCache().remove('tok');
  console.log('Setup finished. Your Google Sheet: ' + ss.getUrl() + '  The PIN is in its Settings tab.');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Mondays Cafe').addItem('Set up tabs', 'setup').addToUi();
}

/** Tells open apps when the owner edits the Sheet by hand. */
function onEdit(e) {
  try {
    const sh = e.range.getSheet();
    if (sh.getName() === 'Orders') {
      const first = Math.max(2, e.range.getRow()), n = e.range.getLastRow() - first + 1;
      if (n > 0 && n <= 2000) sh.getRange(first, col_('Updated'), n, 1).setValue(Date.now());
    }
    CacheService.getScriptCache().removeAll(['rev', 'tok']);
  } catch (err) { /* the app still refreshes fully every few minutes */ }
}

/* ---------------- web app ---------------- */

function doGet() {
  return HtmlService.createHtmlOutput(PAGE_)
    .setTitle('Mondays Cafe orders')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** The only way the page reads or writes. Always answers with a JSON string. */
function api(name, token, argsJson) {
  try {
    const args = JSON.parse(argsJson || '{}');
    if (name === 'login') return ok_(login_(args.pin));
    if (!token || token !== expectedToken_()) fail_('Please enter the PIN again.', 'AUTH');
    if (name === 'state') return ok_(state_(args));
    const writes = { placeOrder: placeOrder_, updateOrder: updateOrder_, saveDish: saveDish_, deleteDish: deleteDish_, saveSettings: saveSettings_ };
    if (!Object.prototype.hasOwnProperty.call(writes, name)) fail_('Unknown request.');
    return ok_(locked_(function () { return writes[name](args); }));
  } catch (err) {
    if (!err.forUser) console.error(err && err.stack || err);
    return JSON.stringify({ ok: false, code: err.code || '', error: err.forUser ? err.message : 'Something went wrong in the Google Sheet. Try again.' });
  }
}

/* ---------------- sign-in ---------------- */

function login_(pin) {
  const cache = CacheService.getScriptCache(), fails = Number(cache.get('fails') || 0);
  if (fails >= 8) fail_('Too many wrong PINs. Wait 10 minutes and try again.');
  const real = settings_()['PIN'];
  if (real.length < 6) fail_('The owner needs to set a PIN of at least 6 digits in the Settings tab.');
  if (String(pin || '').trim() !== real) {
    cache.put('fails', String(fails + 1), 600);
    fail_('That PIN is not right.');
  }
  return { token: tokenFor_(real) };
}

/* Changing the PIN changes this value, which signs every device out. */
function tokenFor_(pin) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('v1:' + pin, secret_()));
}

function expectedToken_() {
  const cache = CacheService.getScriptCache();
  let t = cache.get('tok');
  if (!t) {
    const pin = settings_()['PIN'];
    if (pin.length < 6) fail_('The owner needs to set a PIN of at least 6 digits in the Settings tab.', 'AUTH');
    t = tokenFor_(pin);
    cache.put('tok', t, 300);
  }
  return t;
}

function secret_() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty('secret');
  if (!s) {
    s = locked_(function () {
      const again = props.getProperty('secret');
      if (again) return again;
      const made = Utilities.getUuid() + Utilities.getUuid();
      props.setProperty('secret', made);
      return made;
    });
  }
  return s;
}

/* ---------------- reading ---------------- */

function state_(args) {
  /* rev is read before the data, so a write that lands in between is picked up next time */
  const cache = CacheService.getScriptCache();
  let rev = cache.get('rev');
  if (!rev) rev = changed_();
  if (args.rev && args.rev === rev) return { same: true };
  const now = Date.now(), since = Number(args.since) || 0;
  const s = settings_();
  return {
    rev: rev,
    since: now - 20000,
    full: !since,
    menu: menu_(),
    cfg: { name: s['Cafe name'], cur: s['Currency'], addr: s['Address'], foot: s['Receipt message'], staff: s['Staff names'] },
    orders: orders_().filter(function (o) { return !since || o.updated > since; })
  };
}

function orders_() {
  const sh = tab_('Orders'), last = sh.getLastRow();
  if (last < 2) return [];
  const first = Math.max(2, last - 7999);
  const cutoff = day_(new Date(Date.now() - (DAYS_IN_APP - 1) * 86400000));
  return sh.getRange(first, 1, last - first + 1, ORDER_COLS.length).getValues().map(orderFromRow_)
    .filter(function (o) { return o.id && (o.date >= cutoff || ['New', 'Preparing', 'Ready'].indexOf(o.status) >= 0); });
}

function orderFromRow_(r) {
  const v = {};
  ORDER_COLS.forEach(function (c, i) { v[c] = r[i]; });
  let items = [];
  try { items = JSON.parse(v['Items data']) || []; } catch (e) { items = []; }
  const kind = Object.keys(DISCOUNTS).filter(function (k) { return DISCOUNTS[k] === String(v['Discount type']); })[0] || 'none';
  return {
    id: String(v['Order ID']), date: v['Date'] instanceof Date ? day_(v['Date']) : String(v['Date']),
    ts: num_(v['Timestamp']), no: num_(v['Order no']), type: String(v['Type']), table: String(v['Table/ref']),
    customer: String(v['Customer']), phone: String(v['Phone']), items: items, subtotal: num_(v['Subtotal']),
    discType: kind, discount: num_(v['Discount']), fee: num_(v['Delivery fee']), total: num_(v['Total']),
    paid: /^(yes|true)$/i.test(String(v['Paid']).trim()), method: String(v['Method']), tendered: num_(v['Cash received']),
    change: num_(v['Change']), status: STATUSES.indexOf(String(v['Status'])) >= 0 ? String(v['Status']) : 'New',
    by: String(v['Staff']), note: String(v['Kitchen note']), updated: num_(v['Updated'])
  };
}

/** Dishes typed straight into the Menu tab get an ID the first time they are read. */
function menu_() {
  const sh = tab_('Menu'), last = sh.getLastRow();
  if (last < 2) return [];
  const read = function () { return sh.getRange(2, 1, last - 1, MENU_COLS.length).getValues(); };
  let rows = read();
  const missing = function (r) { return String(r[0]).trim() && !String(r[6]).trim(); };
  if (rows.some(missing)) {
    rows = locked_(function () {
      const fresh = read();
      fresh.forEach(function (r, i) { if (missing(r)) { r[6] = newId_(); sh.getRange(i + 2, 7).setValue(r[6]); } });
      SpreadsheetApp.flush();
      return fresh;
    });
  }
  return rows.filter(function (r) { return String(r[0]).trim(); }).map(function (r) {
    return { id: String(r[6]), name: String(r[0]).trim(), cat: String(r[1]).trim() || 'Other', price: num_(r[2]), cost: num_(r[3]), desc: String(r[4]).trim(), on: r[5] !== true };
  });
}

function settings_() {
  const out = {};
  SETTINGS.forEach(function (s) { out[s[0]] = ''; });
  const sh = tab_('Settings');
  sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 2).getValues().forEach(function (r) { if (r[0] in out) out[r[0]] = String(r[1]).trim(); });
  return out;
}

/* ---------------- writing (always inside the lock) ---------------- */

function placeOrder_(a) {
  if (!/^o[a-z0-9]{8,40}$/.test(String(a.id))) fail_('Bad order. Reload the page and try again.');
  const sh = tab_('Orders'), already = findRow_(sh, col_('Order ID'), a.id);
  if (already) return orderAt_(sh, already); /* a retry after a lost reply must not make a second order */

  const menu = {};
  menu_().forEach(function (m) { menu[m.id] = m; });
  if (!Array.isArray(a.items) || !a.items.length || a.items.length > 100) fail_('Add at least one dish.');
  const items = a.items.map(function (i) {
    const m = menu[i.id], qty = Math.floor(Number(i.qty));
    if (!m) fail_('A dish in this order is no longer on the menu. Remove it and try again.');
    if (!m.on) fail_(m.name + ' is sold out.');
    if (!(qty >= 1 && qty <= 999)) fail_('Check the quantity of ' + m.name + '.');
    return { id: m.id, name: m.name, cat: m.cat, price: m.price, cost: m.cost, qty: qty };
  });
  const type = TYPES.indexOf(a.type) >= 0 ? a.type : 'Dine-in';
  const kind = Object.prototype.hasOwnProperty.call(DISCOUNTS, a.disc) ? a.disc : 'none';
  const sub = r2_(items.reduce(function (s, i) { return s + i.price * i.qty; }, 0));
  const disc = r2_(kind === 'senior' ? sub * 0.2 : kind === 'pct10' ? sub * 0.1 : kind === 'custom' ? Math.min(sub, pos_(a.discAmt)) : 0);
  const fee = type === 'Delivery' ? r2_(pos_(a.fee)) : 0, total = r2_(sub - disc + fee);
  if (Math.abs(total - Number(a.total)) > 0.01) fail_('A price on the menu just changed. Check the new total, then place the order.', 'PRICE');
  const method = METHODS.indexOf(a.method) >= 0 ? a.method : '';
  const tendered = method === 'Cash' ? (pos_(a.tendered) || total) : 0;
  if (method === 'Cash' && tendered < total) fail_('Cash received is less than the total.');

  const now = new Date(), date = day_(now);
  const o = {
    'Date': text_(date), 'Time': text_(Utilities.formatDate(now, TZ, 'h:mm a')), 'Order no': nextNo_(sh, date), 'Type': type,
    'Table/ref': text_(a.table), 'Customer': text_(a.customer), 'Phone': type === 'Delivery' ? text_(a.phone) : '',
    'Items': text_(items.map(function (i) { return i.qty + 'x ' + i.name; }).join(', '), 5000),
    'Dishes': items.reduce(function (s, i) { return s + i.qty; }, 0), 'Subtotal': sub, 'Discount type': text_(DISCOUNTS[kind]),
    'Discount': disc, 'Delivery fee': fee, 'Total': total, 'Paid': method ? 'Yes' : 'No', 'Method': method,
    'Cash received': tendered, 'Change': method === 'Cash' ? r2_(tendered - total) : 0, 'Status': 'New', 'Staff': text_(a.by),
    'Kitchen note': text_(a.note), 'Cost': r2_(items.reduce(function (s, i) { return s + i.cost * i.qty; }, 0)),
    'Order ID': a.id, 'Items data': JSON.stringify(items), 'Timestamp': now.getTime(), 'Updated': now.getTime()
  };
  const row = append_(sh, [ORDER_COLS.map(function (c) { return o[c]; })]);
  append_(tab_('Items sold'), items.map(function (i) {
    return [o['Date'], o['Order no'], text_(i.name), text_(i.cat), i.qty, i.price, r2_(i.qty * i.price), 'New', a.id];
  }));
  changed_();
  return orderAt_(sh, row);
}

function updateOrder_(a) {
  const sh = tab_('Orders'), row = findRow_(sh, col_('Order ID'), String(a.id || ''));
  if (!row) fail_('That order is no longer in the Sheet.');
  const set = function (c, v) { sh.getRange(row, col_(c)).setValue(v); };
  if (a.status !== undefined) {
    if (STATUSES.indexOf(a.status) < 0) fail_('Unknown status.');
    set('Status', a.status);
    const it = tab_('Items sold');
    if (it.getLastRow() > 1) {
      it.getRange(2, 9, it.getLastRow() - 1, 1).createTextFinder(String(a.id)).matchEntireCell(true).findAll()
        .forEach(function (cell) { it.getRange(cell.getRow(), 8).setValue(a.status); });
    }
  }
  if (a.method !== undefined) {
    if (METHODS.indexOf(a.method) < 0) fail_('Unknown payment method.');
    const o = orderAt_(sh, row);
    if (o.paid) fail_('This order is already paid.');
    set('Paid', 'Yes');
    set('Method', a.method);
    set('Cash received', a.method === 'Cash' ? o.total : 0);
    set('Change', 0);
  }
  set('Updated', Date.now());
  changed_();
  return orderAt_(sh, row);
}

function saveDish_(a) {
  const sh = tab_('Menu');
  let row = a.id ? findRow_(sh, 7, String(a.id)) : 0;
  if (a.id && !row) fail_('That dish is no longer on the menu.');
  if (a.onlyAvailability) {
    if (!row) fail_('Choose a dish first.');
    sh.getRange(row, 6).setValue(!a.on);
  } else {
    if (!String(a.name || '').trim()) fail_('Give the dish a name.');
    const id = a.id || newId_();
    if (!row) { /* unticked checkboxes count as content, so look for the first row with no dish */
      const names = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
      row = names.findIndex(function (r) { return !String(r[0]).trim(); }) + 1 || names.length + 1;
      if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
      sh.getRange(row, 6).insertCheckboxes();
    }
    sh.getRange(row, 1, 1, 7).setValues([[text_(a.name), text_(a.cat || 'Other'), r2_(pos_(a.price)), pos_(a.cost) ? r2_(pos_(a.cost)) : '', text_(a.desc), !a.on, id]]);
  }
  changed_();
  return { menu: menu_() };
}

function deleteDish_(a) {
  const sh = tab_('Menu'), row = findRow_(sh, 7, String(a.id || ''));
  if (row) sh.deleteRow(row);
  changed_();
  return { menu: menu_() };
}

/** The PIN is deliberately not changeable from the app, only in the Sheet. */
function saveSettings_(a) {
  const sh = tab_('Settings'), map = { 'Cafe name': a.name, 'Currency': a.cur, 'Address': a.addr, 'Receipt message': a.foot, 'Staff names': a.staff };
  Object.keys(map).forEach(function (k) {
    const row = findRow_(sh, 1, k);
    if (row) sh.getRange(row, 2).setValue(text_(map[k])); else append_(sh, [[k, text_(map[k])]]);
  });
  changed_();
  return {};
}

/* ---------------- helpers ---------------- */

function ok_(data) { return JSON.stringify({ ok: true, data: data }); }
function fail_(message, code) { const e = new Error(message); e.forUser = true; e.code = code || ''; throw e; }
/** The Sheet this project is attached to, or the one setup() made. Null before setup. */
let book_cache_ = null;
function book_() {
  if (book_cache_) return book_cache_;
  book_cache_ = SpreadsheetApp.getActiveSpreadsheet();
  if (!book_cache_) {
    const id = PropertiesService.getScriptProperties().getProperty('sheetId');
    if (id) book_cache_ = SpreadsheetApp.openById(id);
  }
  return book_cache_;
}
function tab_(name) {
  const ss = book_();
  if (!ss) fail_('The owner needs to run setup first.');
  const sh = ss.getSheetByName(name);
  if (!sh) fail_('The "' + name + '" tab is missing. The owner needs to run setup in the Google Sheet.');
  return sh;
}
function makeTab_(ss, name, cols) {
  if (ss.getSheetByName(name)) return null;
  const sh = ss.insertSheet(name);
  if (sh.getMaxColumns() < cols.length) sh.insertColumnsAfter(sh.getMaxColumns(), cols.length - sh.getMaxColumns());
  sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#7A1230').setFontColor('#F6E9D2');
  sh.setFrozenRows(1);
  return sh;
}
function append_(sh, rows) {
  const at = sh.getLastRow() + 1, short = at + rows.length - 1 - sh.getMaxRows();
  if (short > 0) sh.insertRowsAfter(sh.getMaxRows(), short + 200);
  sh.getRange(at, 1, rows.length, rows[0].length).setValues(rows);
  return at;
}
function orderAt_(sh, row) { return orderFromRow_(sh.getRange(row, 1, 1, ORDER_COLS.length).getValues()[0]); }
function col_(name) { return ORDER_COLS.indexOf(name) + 1; }
function findRow_(sh, column, value) {
  if (!value || sh.getLastRow() < 2) return 0;
  const hit = sh.getRange(2, column, sh.getLastRow() - 1, 1).createTextFinder(value).matchCase(true).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : 0;
}
function nextNo_(sh, date) {
  const last = sh.getLastRow();
  if (last < 2) return 1;
  const first = Math.max(2, last - 1999);
  return sh.getRange(first, 1, last - first + 1, 3).getValues().reduce(function (max, r) {
    return (r[0] instanceof Date ? day_(r[0]) : String(r[0])) === date ? Math.max(max, num_(r[2])) : max;
  }, 0) + 1;
}
/** Marks the data as changed. Written cells are flushed first so nobody reads old values under the new mark. */
function changed_() {
  SpreadsheetApp.flush();
  const rev = Utilities.getUuid();
  CacheService.getScriptCache().put('rev', rev, 21600);
  return rev;
}
let lockHeld_ = false;
function locked_(fn) {
  if (lockHeld_) return fn();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) fail_('The Sheet is busy. Try again in a moment.');
  lockHeld_ = true;
  try { return fn(); } finally { SpreadsheetApp.flush(); lockHeld_ = false; lock.releaseLock(); }
}
/** The leading apostrophe makes Sheets keep the value as plain text, so "=..." never runs and 0961... keeps its zero. */
function text_(v, max) {
  const s = String(v === undefined || v === null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max || 300);
  return s ? "'" + s : '';
}
function newId_() { return 'd' + Utilities.getUuid().replace(/-/g, '').slice(0, 12); }
function day_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function num_(v) { const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; }
function pos_(v) { return Math.max(0, num_(v)); }
function r2_(v) { return Math.round((v + Number.EPSILON) * 100) / 100; }

/* The app screen, kept in this same file so there is only one thing to paste. */
const PAGE_ = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<title>Mondays Cafe orders</title>\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link href=\"https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Fraunces:opsz,wght@9..144,700;9..144,900&display=swap\" rel=\"stylesheet\">\n<style>\n:root{color-scheme:light dark;\n--bg:light-dark(#FBF4E8,#170a0f);--card:light-dark(#fff,#24121a);--soft:light-dark(#F4E8D2,#321c26);--ink:light-dark(#2A1018,#F6E9D2);--mute:light-dark(#6b4c55,#c7aeb5);--line:light-dark(#e8dac0,#43262f);\n--maroon:#7A1230;--mtext:light-dark(#7A1230,#f2a0b6);--teal:#357069;--ttext:light-dark(#2f6b64,#7CC4BB);--sun:#F2B544;--cream:#F6E9D2;--red:light-dark(#b3261e,#ff8a80);--cartw:320px}\n*{box-sizing:border-box;min-width:0}\n[hidden]{display:none!important}\nbody{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 \"DM Sans\",system-ui,sans-serif;overflow-x:clip;padding-bottom:calc(84px + env(safe-area-inset-bottom))}\nh1,h2,h3,.f{font-family:Fraunces,Georgia,serif;font-weight:900;line-height:1.08;margin:0}\n.hand{font-family:Caveat,cursive;font-weight:700}\nbutton,input,select,textarea{font:inherit;color:inherit}\nbutton{cursor:pointer;border:0;background:none;min-height:44px;border-radius:12px;padding:10px 16px;font-weight:700}\n:focus-visible{outline:3px solid var(--sun);outline-offset:2px}\ninput,select,textarea{font-size:16px;width:100%;min-height:44px;padding:9px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card)}\ninput::placeholder{color:var(--mute);opacity:.8}\nlabel,.lb{font-size:13px;font-weight:700;color:var(--mute);display:block;margin-bottom:5px}\nmain{padding:14px 14px 28px;max-width:1280px}\n\n/* phone: slim bar on top, tabs at the bottom */\n.side{display:contents}\nheader{background:var(--maroon);color:var(--cream);border-bottom:4px solid var(--sun);display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 14px}\n.brand{display:flex;align-items:center;gap:10px}\n.brand svg{width:42px;height:36px;flex:none}\nheader h1{font-size:21px;white-space:nowrap}\nheader .hand{color:var(--sun);font-size:18px;line-height:1}\n.meta{display:flex;align-items:center;gap:8px}\n#sync{font-size:13px;white-space:nowrap;font-weight:700;display:flex;align-items:center;gap:6px}\n#sync::before{content:\"\";width:9px;height:9px;border-radius:50%;background:var(--sun)}\n#sync.ok::before{background:#7CC4BB}\n#who{background:#5e0c24;color:var(--cream);border:0;min-height:44px;width:auto;max-width:112px;font-size:16px;padding:4px 8px}\nnav{position:fixed;inset:auto 0 0 0;z-index:20;background:var(--card);border-top:1.5px solid var(--line);display:grid;grid-template-columns:repeat(5,minmax(0,1fr));padding:4px 4px env(safe-area-inset-bottom)}\nnav button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:4px 2px 7px;color:var(--mute);font-size:12px;position:relative}\nnav svg{width:44px;height:28px;padding:3px 0;border-radius:14px}\nnav button[aria-current]{color:var(--mtext)}\nnav button[aria-current] svg{background:var(--sun);color:#2A1018}\n.badge{position:absolute;top:2px;left:calc(50% + 10px);background:var(--maroon);color:var(--cream);font-size:12px;min-width:20px;height:20px;border-radius:10px;padding:0 5px;line-height:20px}\n\nsection[hidden]{display:none}\n.head{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:10px;margin-bottom:14px}\n.head h2{font-size:clamp(28px,4vw,38px);color:var(--mtext)}\n.head .hand{font-size:22px;line-height:1.1;color:var(--ttext)}\n\n.pri{background:var(--maroon);color:var(--cream)}\n.sec{background:var(--soft)}\n.teal{background:var(--teal);color:#fff}\n.sunb{background:var(--sun);color:#2A1018}\n.ghost{border:1.5px solid var(--line)}\n.del{color:var(--red)}\n.sm{padding:8px 14px;font-size:14px}\n.big{width:100%;min-height:56px;font-size:18px;border-radius:16px}\nbutton:disabled{opacity:.45;cursor:default}\n.seg{display:flex;gap:6px}\n.seg button{background:var(--soft);flex:1 1 0;padding:8px 4px;font-size:15px}\n.seg button[aria-pressed=true]{background:var(--maroon);color:var(--cream)}\n.chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -14px;padding:2px 14px 4px}\n.chips::-webkit-scrollbar{display:none}\n.chips button{flex:none;background:var(--card);border:1.5px solid var(--line);border-radius:99px;padding:6px 16px;font-size:15px}\n.chips button[aria-pressed=true]{background:var(--teal);border-color:var(--teal);color:#fff}\n\n/* order screen */\n.bar{position:sticky;top:0;z-index:10;background:var(--bg);margin:-14px -14px 0;padding:12px 14px 8px;display:grid;gap:10px}\n.bar .t{display:none}\n#find,#mfind{border-radius:99px;padding-inline-start:18px}\n.catH{display:flex;align-items:baseline;gap:10px;font-size:22px;color:var(--mtext);margin:18px 0 10px}\n.catH small{font:700 14px \"DM Sans\",sans-serif;color:var(--mute)}\n.tiles>div:first-child .catH{margin-top:8px}\n.tg{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(158px,1fr))}\n.tile{position:relative;background:var(--card);border:1.5px solid var(--line);border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:8px;text-align:start;min-height:128px}\nbutton.tile{transition:transform .08s}\nbutton.tile:active,.opt:active{transform:scale(.97)}\n.tile .hd{display:flex;gap:10px;align-items:center}\n.ic{flex:none;width:46px;height:46px;border-radius:50%;background:#F6E9D2;display:grid;place-items:center}\n.ic svg{width:36px;height:36px}\n.tile b{font-size:16px;line-height:1.2}\n.tile small{color:var(--mute);font-size:13px;font-weight:500;display:block}\n.tile .ft{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px}\n.pr{font-family:Fraunces,serif;font-weight:900;font-size:22px;color:var(--mtext)}\n.plus{width:36px;height:36px;border-radius:50%;background:var(--soft);display:grid;place-items:center;font-size:22px;font-weight:500;line-height:1}\n.in .plus{background:var(--maroon);color:var(--cream);font-size:16px;font-weight:700}\n.tile.in{border-color:var(--maroon);box-shadow:inset 0 0 0 1px var(--maroon)}\n.star{position:absolute;top:-7px;right:10px;background:var(--sun);color:#2A1018;font-size:12px;font-weight:700;border-radius:99px;padding:1px 9px}\n.duo .ft{align-items:stretch}\n.opt{position:relative;flex:1;background:var(--soft);padding:7px 4px 6px;min-height:58px;line-height:1.2;font-size:13px;color:var(--mute);text-align:center}\n.opt span{display:block;font-family:Fraunces,serif;font-weight:900;font-size:19px;color:var(--mtext)}\n.opt.in{background:var(--maroon);color:var(--cream)}.opt.in span{color:var(--cream)}\n.opt em{position:absolute;top:-8px;right:-5px;background:var(--sun);color:#2A1018;font-style:normal;font-weight:700;min-width:24px;height:24px;border-radius:12px;line-height:24px;padding:0 6px}\n.out{opacity:.5}\n.out .pr,.opt.out span{text-decoration:line-through}\n.empty{background:var(--card);border:2px dashed var(--line);border-radius:18px;padding:32px 20px;text-align:center;color:var(--mute)}\n\n/* the order itself: total and button always in view */\n.cart{position:fixed;inset:auto 0 0 0;z-index:30;background:var(--card);border-radius:24px 24px 0 0;height:92vh;height:92dvh;display:flex;flex-direction:column;transform:translateY(105%);visibility:hidden;transition:transform .22s,visibility .22s}\nbody.cartOpen{overflow:hidden}\nbody.cartOpen .cart{transform:none;visibility:visible}\nbody.cartOpen #scrim{display:block}\n#scrim{display:none;position:fixed;inset:0;background:rgba(20,6,10,.55);z-index:25}\n.cHead{display:flex;align-items:center;gap:6px;padding:14px 16px 8px}\n.cHead h3{font-size:24px;color:var(--mtext);margin-inline-end:auto}\n.cBody{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:0 16px 16px;display:flex;flex-direction:column;gap:14px}\n.cFoot{border-top:1.5px solid var(--line);padding:10px 16px calc(14px + env(safe-area-inset-bottom));display:grid;gap:8px}\n.cart.none .form,.cart.none .cFoot,.cart.none #clearCart{display:none}\n.form{display:flex;flex-direction:column;gap:14px}\n.line{display:grid;grid-template-columns:minmax(0,1fr) auto 68px;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}\n.line .nm{font-weight:700;line-height:1.25}.line .nm small{display:block;color:var(--mute);font-weight:500}\n.step{display:flex;align-items:center;background:var(--soft);border-radius:12px}\n.step button{width:42px;padding:0;font-size:20px}\n.step span{min-width:22px;text-align:center;font-weight:700}\n.line .amt{font-weight:700;text-align:end}\n.blank{text-align:center;color:var(--mute);padding:40px 10px;margin:auto}\n.blank svg{width:92px;height:92px;display:block;margin:0 auto 10px}\n.two{display:grid;gap:10px;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}\n#xt{display:grid;gap:10px;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}#xt details[open],#xt details.on{grid-column:1/-1}\ndetails{border:1.5px solid var(--line);border-radius:12px;padding:0 12px}\ndetails[open]{padding-bottom:12px}\nsummary{cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center;gap:8px;list-style:none}\nsummary::-webkit-details-marker{display:none}\nsummary::before{content:\"+\";font-size:20px;color:var(--ttext);width:14px}details[open] summary::before{content:\"−\"}\nsummary span{margin-inline-start:auto;color:var(--mute);font-weight:500;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%}\n#disc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}\n.tot div{display:flex;justify-content:space-between;color:var(--mute);font-size:15px}\n.tot .grand{font-family:Fraunces,serif;font-weight:900;font-size:28px;line-height:1.25;color:var(--mtext)}\n.change{background:var(--teal);color:#fff;border-radius:12px;padding:8px 14px;display:flex;justify-content:space-between;font-weight:700;font-size:18px}\n.change.short{background:#b3261e}\n#cartBar{display:flex;position:fixed;left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:19;background:var(--maroon);color:var(--cream);border-radius:18px;padding:10px 12px 10px 18px;min-height:58px;align-items:center;justify-content:space-between;box-shadow:0 8px 24px rgba(42,16,24,.35);font-size:17px}\n#cartBar b{background:var(--sun);color:#2A1018;border-radius:12px;padding:6px 12px}\nbody.hasCart #v-order{padding-bottom:70px}\n\n/* sign in */\n#login{position:fixed;inset:0;z-index:100;background:var(--maroon);color:var(--cream);display:grid;place-items:center;padding:20px;overflow:auto}\n#login form{width:min(340px,100%);text-align:center;display:grid;gap:14px}\n#login h2{font-size:38px}#login .hand{color:var(--sun);font-size:26px}\n#login input{text-align:center;font-size:28px;letter-spacing:8px;background:#fff;color:#2A1018;min-height:60px}\n#login label{color:var(--cream);font-size:16px}\n#login p{margin:0;min-height:24px;font-weight:700;color:var(--sun)}\n\n/* kitchen */\n.board{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);align-items:start}\n.col h3{font-size:20px;display:flex;justify-content:space-between;align-items:center;border-radius:14px;padding:10px 14px;margin-bottom:10px;background:var(--sun);color:#2A1018}\n.col:nth-child(2) h3{background:var(--teal);color:#fff}.col:nth-child(3) h3{background:var(--maroon);color:var(--cream)}\n.col h3 span{font:700 17px \"DM Sans\",sans-serif}\n.tk{background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:12px 14px;margin-bottom:10px}\n.tk .top{display:flex;justify-content:space-between;align-items:center;gap:8px}\n.tk .no{font-family:Fraunces,serif;font-weight:900;font-size:28px;line-height:1.1;color:var(--mtext)}\n.tk .age{font-size:14px;font-weight:700;color:var(--mute)}.tk .age.late{background:#b3261e;color:#fff;border-radius:99px;padding:2px 10px}\n.tk ul{margin:8px 0;padding:0;list-style:none}.tk li{padding:3px 0;font-size:18px;line-height:1.3;display:flex;gap:10px}.tk li b{color:var(--ttext);min-width:28px}\n.kn{background:var(--soft);border-radius:10px;padding:8px 12px;margin:0 0 10px;font-weight:700}\n.tag{display:inline-block;font-size:13px;font-weight:700;border-radius:99px;padding:2px 10px;background:var(--soft)}\n.tag.unpaid{background:#ffe1dc;color:#8c1d12}\n.acts{display:flex;gap:8px}.acts button:first-child{flex:1}\n\n/* sales */\n.stats{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}\n.stat{background:var(--card);border:1.5px solid var(--line);border-radius:18px;padding:14px 16px}\n.stat.hero{background:var(--maroon);color:var(--cream);border-color:var(--maroon);grid-column:1/-1}\n.stat.hero small{color:#f3d9c7}.stat.hero .v{font-size:46px}\n.stat small{font-size:13px;font-weight:700;color:var(--mute);display:block;line-height:1.35}\n.stat .v{font-family:Fraunces,serif;font-weight:900;font-size:28px;line-height:1.1;margin:4px 0;overflow-wrap:anywhere}\n.up{color:var(--ttext)}.down{color:var(--red)}.stat.hero .up{color:#9fe3d6}.stat.hero .down{color:#ffb4a8}\n.grid2{display:grid;gap:12px;margin-top:12px;grid-template-columns:minmax(0,1fr);align-items:start}\n.gc{display:grid;gap:12px}\n.panel{background:var(--card);border:1.5px solid var(--line);border-radius:18px;padding:16px}\n.panel h3{font-size:20px;margin-bottom:12px;color:var(--mtext)}\n.panel .stats .stat{background:var(--soft);border:0;padding:12px}\n.hours{display:flex;align-items:end;gap:4px;height:150px;border-bottom:2px solid var(--line)}\n.hours div{flex:1;display:flex;flex-direction:column;justify-content:end;height:100%}\n.hours i{display:block;width:100%;background:var(--sun);border-radius:5px 5px 0 0;min-height:2px}\n.hours div.pk i{background:var(--maroon)}\n.hl{display:flex;gap:4px;font-size:12px;color:var(--mute)}.hl span{flex:1;text-align:center}\n.bars>div{display:grid;grid-template-columns:minmax(0,8.5em) minmax(0,1fr) auto;gap:10px;align-items:center;padding:5px 0;font-size:15px;line-height:1.25}\n.bars i{display:block;height:18px;background:var(--teal);border-radius:6px;min-width:3px}\n.bars .today i{background:var(--maroon)}\n.bars b{white-space:nowrap}\n\n/* orders list */\n.filters{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end;margin-bottom:10px}\n.filters>div:last-child{grid-column:1/-1}\n.sum{font-weight:700;margin:12px 0}\n.olist{display:grid;gap:8px}\n.orow{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:12px 14px;text-align:start;width:100%;font-weight:400}\n.orow .no{font-family:Fraunces,serif;font-weight:900;font-size:22px;color:var(--mtext);min-width:46px}\n.orow .it{color:var(--mute);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.orow .r{text-align:end}.orow .r b{display:block;font-size:17px}\n.st{font-size:13px;font-weight:700;border-radius:99px;padding:2px 9px;white-space:nowrap}\n.st.New{background:#fff0c9;color:#6b4a00}.st.Preparing{background:#d3efeb;color:#1f5a53}.st.Ready{background:#f6d6df;color:#7A1230}.st.Done{background:#e9e2d6;color:#4b3a33}.st.Cancelled{background:#eee;color:#666;text-decoration:line-through}\n\n/* menu admin */\n.mg{display:grid;gap:8px}\n.mrow{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:10px;align-items:center;background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:8px 10px}\n.mrow .ic{width:40px;height:40px}.mrow .ic svg{width:31px;height:31px}\n.mrow .p{font-weight:700;line-height:1.25}\n.switch{display:flex;align-items:center;gap:8px;font-size:14px;margin:0;min-height:44px;cursor:pointer}\n.switch input{appearance:none;width:46px;min-height:28px;height:28px;border-radius:14px;border:0;background:#a08f8a;position:relative;padding:0;flex:none;cursor:pointer;transition:background .15s}\n.switch input::after{content:\"\";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .15s}\n.switch input:checked{background:var(--teal)}.switch input:checked::after{transform:translateX(18px)}\n.sl{width:58px}\n\n.modal{position:fixed;inset:0;z-index:40;display:grid;place-items:end center;background:rgba(20,6,10,.55)}\n.modal>div{background:var(--bg);width:min(560px,100%);max-height:92vh;overflow:auto;border-radius:24px 24px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom))}\n.modal h3{font-size:28px;color:var(--mtext)}\n.rcpt{background:var(--card);border-radius:14px;padding:14px;white-space:pre-wrap;font:14px/1.5 ui-monospace,Menlo,Consolas,monospace;margin:12px 0}\n.row{display:flex;flex-wrap:wrap;gap:8px}.row>button{flex:1 1 auto}\n.note{font-size:14px;color:var(--mute)}\n#toast{position:fixed;left:50%;top:14px;transform:translate(-50%,-20px);background:var(--ink);color:var(--bg);padding:12px 20px;border-radius:14px;opacity:0;transition:.2s;pointer-events:none;z-index:120;font-weight:700;width:max-content;max-width:88vw;text-align:center}\n#toast.on{opacity:1;transform:translate(-50%,0)}\n#banner{background:var(--sun);color:#2A1018;padding:10px 16px;font-size:15px;font-weight:700;text-align:center}\n.done{text-align:center;padding:6px 0}\n.done .f{font-size:64px;color:var(--mtext)}\n\n/* tablet: slim side rail, order always open on the right */\n@media(min-width:700px){\n body{padding:0 0 0 88px}\n main{padding:22px 22px 40px}\n .side{position:fixed;inset:0 auto 0 0;width:88px;display:flex;flex-direction:column;background:var(--maroon);color:var(--cream);border-inline-end:5px solid var(--sun);z-index:20;overflow-y:auto}\n .side>header{display:contents}\n .brand{order:1;justify-content:center;padding:18px 0 10px}.brand>div{display:none}\n nav{order:2;position:static;flex:1;display:flex;flex-direction:column;gap:6px;background:none;border:0;padding:10px 8px}\n nav button{color:#efd6d3;padding:8px 2px;font-size:13px;border-radius:14px}\n nav button:hover{background:#8d2342}\n nav button[aria-current]{background:var(--cream);color:var(--maroon)}\n nav button[aria-current] svg{background:none;color:inherit}\n .badge{background:var(--sun);color:#2A1018;top:4px}\n .meta{order:3;flex-direction:column;padding:12px 8px 16px}\n #sync{font-size:12px;white-space:normal;text-align:center}\n #who{width:100%;max-width:none;font-size:14px;padding:4px}\n #v-order,body.hasCart #v-order{padding:0 var(--cartw) 0 0}\n .cart{inset:0 0 0 auto;width:var(--cartw);height:auto;border-radius:0;border-inline-start:1.5px solid var(--line);transform:none;visibility:visible;transition:none;z-index:15}\n body.cartOpen{overflow:auto}body.cartOpen #scrim{display:none}\n #cartBar,#closeCart{display:none}\n .cHead{padding-top:20px}\n .bar{margin:-22px -22px 0;padding:22px 22px 10px}\n .bar .t{display:flex;align-items:end;justify-content:space-between;gap:16px}\n .bar .t h2{font-size:34px;color:var(--mtext)}\n .chips{margin:0 -22px;padding:2px 22px 4px}\n .tg{grid-template-columns:repeat(auto-fill,minmax(145px,1fr))}\n .modal{place-items:center}.modal>div{border-radius:24px;padding:26px}\n .board{grid-template-columns:repeat(3,minmax(0,1fr))}\n .filters{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.filters>div:last-child{grid-column:auto/span 2}\n .stats.k{grid-template-columns:repeat(4,minmax(0,1fr))}\n .grid2{grid-template-columns:repeat(2,minmax(0,1fr))}\n .mg{grid-template-columns:repeat(auto-fill,minmax(330px,1fr))}\n #toast{top:auto;bottom:26px;transform:translate(-50%,20px)}\n}\n@media(min-width:700px) and (max-width:1039px){.tile .hd{flex-direction:column;align-items:start;gap:6px}}\n/* laptop: full side menu */\n@media(min-width:1040px){\n :root{--cartw:390px}\n .chips{margin:0;padding:0;flex-wrap:wrap;overflow:visible}\n body{padding-left:216px}\n .side{width:216px}\n .brand{justify-content:start;padding:22px 12px 14px}.brand>div{display:block}\n header h1{font-size:19px}.brand svg{width:36px;height:31px}\n nav{padding:10px 12px}\n nav button{flex-direction:row;gap:10px;font-size:16px;padding:10px 12px;min-height:50px}\n nav svg{width:24px;height:24px;padding:0}\n .badge{position:static;margin-inline-start:auto}\n .meta{align-items:stretch;padding:12px 16px 20px}\n #sync{font-size:14px}#who{font-size:16px;padding:8px 10px}\n main{padding:26px 30px 40px}\n .bar{margin:-26px -30px 0;padding:24px 30px 12px}\n .tg{grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:12px}\n button.tile:hover{border-color:var(--maroon)}.opt:not(.in):hover{background:var(--sun)}\n .stats.k{grid-template-columns:1.5fr repeat(4,minmax(0,1fr))}.stat.hero{grid-column:auto}\n}\n@media(max-width:380px){.tile b{font-size:15px}.tile .hd{gap:7px}.tg{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}.tile{padding:10px}.ic{width:38px;height:38px}.ic svg{width:30px;height:30px}}\n@media(prefers-reduced-motion:reduce){*{transition:none!important}}\n</style>\n</head>\n<body>\n<div id=\"login\" hidden><form id=\"loginForm\">\n <svg width=\"150\" height=\"128\" viewBox=\"0 0 200 170\" aria-hidden=\"true\" style=\"justify-self:center\"><circle cx=\"100\" cy=\"38\" r=\"24\" fill=\"#F2B544\"/><path d=\"M20 140 L62 70 L100 118 L138 70 L180 140\" fill=\"none\" stroke=\"#F6E9D2\" stroke-width=\"14\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M40 158 q15 -10 30 0 t30 0 t30 0 t30 0\" fill=\"none\" stroke=\"#7CC4BB\" stroke-width=\"6\" stroke-linecap=\"round\"/></svg>\n <div><h2>Mondays Cafe</h2><div class=\"hand\">order desk</div></div>\n <div><label for=\"pin\">Enter the cafe PIN</label><input id=\"pin\" type=\"password\" inputmode=\"numeric\" autocomplete=\"current-password\" required></div>\n <button class=\"sunb big\" id=\"pinGo\" type=\"submit\">Open</button>\n <p id=\"pinMsg\" role=\"alert\"></p>\n</form></div>\n<div class=\"side\"><header><div class=\"brand\">\n <svg width=\"46\" height=\"40\" viewBox=\"0 0 200 170\" aria-hidden=\"true\"><circle cx=\"100\" cy=\"38\" r=\"24\" fill=\"#F2B544\"/><path d=\"M20 140 L62 70 L100 118 L138 70 L180 140\" fill=\"none\" stroke=\"#F6E9D2\" stroke-width=\"16\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M40 158 q15 -10 30 0 t30 0 t30 0 t30 0\" fill=\"none\" stroke=\"#7CC4BB\" stroke-width=\"8\" stroke-linecap=\"round\"/></svg>\n <div><h1 id=\"cafeName\">Mondays Cafe</h1><div class=\"hand\">order desk</div></div></div>\n <div class=\"meta\"><span id=\"sync\">Connecting…</span>\n <select id=\"who\" aria-label=\"Who is taking orders\"></select>\n</div></header>\n<nav id=\"tabs\">\n <button type=\"button\" data-v=\"order\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z\"/><path d=\"M17 10h1.5a2.5 2.5 0 0 1 0 5H17\"/><path d=\"M8 3v2M12 3v2\"/></svg>Order</button>\n <button type=\"button\" data-v=\"live\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"5\" height=\"16\" rx=\"1.5\"/><rect x=\"10\" y=\"4\" width=\"5\" height=\"11\" rx=\"1.5\"/><rect x=\"17\" y=\"4\" width=\"4\" height=\"7\" rx=\"1.5\"/></svg>Kitchen<span class=\"badge\" id=\"liveN\" hidden></span></button>\n <button type=\"button\" data-v=\"sales\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20V10M10 20V4M16 20v-7M22 20H2\"/></svg>Sales</button>\n <button type=\"button\" data-v=\"history\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3h12v18l-3-2-3 2-3-2-3 2z\"/><path d=\"M9 8h6M9 12h6\"/></svg>Orders</button>\n <button type=\"button\" data-v=\"menu\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 3v8a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2.5 1-4 3.5-4 7v3h4\"/></svg>Menu</button>\n</nav></div>\n<div id=\"banner\" hidden></div>\n\n<main>\n<!-- ORDER -->\n<section id=\"v-order\">\n <div class=\"bar\">\n  <div class=\"t\"><h2>New order</h2></div>\n  <input id=\"find\" type=\"search\" placeholder=\"Search the menu\" aria-label=\"Search the menu\">\n  <div class=\"chips\" id=\"cats\"></div>\n </div>\n <div class=\"tiles\" id=\"tiles\"></div>\n <aside class=\"cart none\" id=\"cart\" aria-label=\"Current order\">\n  <div class=\"cHead\"><h3>This order</h3><button class=\"sm del\" id=\"clearCart\" type=\"button\">Clear</button><button class=\"sm sec\" id=\"closeCart\" type=\"button\">Back to menu</button></div>\n  <div class=\"cBody\">\n   <div id=\"lines\"></div>\n   <div class=\"form\">\n    <div class=\"seg\" id=\"otype\" role=\"group\" aria-label=\"Order type\"><button type=\"button\" data-v=\"Dine-in\">Dine-in</button><button type=\"button\" data-v=\"Takeout\">Takeout</button><button type=\"button\" data-v=\"Delivery\">Delivery</button></div>\n    <div class=\"two\">\n     <div><label for=\"table\" id=\"tableL\">Table</label><input id=\"table\" autocomplete=\"off\"></div>\n     <div><label for=\"cust\">Customer name</label><input id=\"cust\" autocomplete=\"off\"></div>\n    </div>\n    <div id=\"delivW\" class=\"two\" hidden>\n     <div><label for=\"phone\">Phone</label><input id=\"phone\" inputmode=\"tel\" autocomplete=\"off\"></div>\n     <div><label for=\"fee\">Delivery fee</label><input id=\"fee\" type=\"number\" inputmode=\"decimal\" min=\"0\" value=\"0\"></div>\n    </div>\n    <div id=\"xt\"><details id=\"dDisc\"><summary>Discount <span id=\"discL\"></span></summary>\n     <div class=\"seg\" id=\"disc\"><button type=\"button\" data-v=\"none\">None</button><button type=\"button\" data-v=\"senior\">Senior/PWD 20%</button><button type=\"button\" data-v=\"pct10\">10%</button><button type=\"button\" data-v=\"custom\">Amount</button></div>\n     <input id=\"discAmt\" type=\"number\" inputmode=\"decimal\" min=\"0\" placeholder=\"Discount amount\" hidden style=\"margin-top:8px\" aria-label=\"Discount amount\">\n    </details>\n    <details id=\"dNote\"><summary>Kitchen note <span id=\"noteL\"></span></summary>\n     <input id=\"onote\" placeholder=\"e.g. less sugar, no onions\" autocomplete=\"off\" aria-label=\"Kitchen note\">\n    </details></div>\n    <div><div class=\"lb\">Payment</div>\n     <div class=\"seg\" id=\"pay\" role=\"group\" aria-label=\"Payment\"><button type=\"button\" data-v=\"Cash\">Cash</button><button type=\"button\" data-v=\"GCash\">GCash</button><button type=\"button\" data-v=\"Maya\">Maya</button><button type=\"button\" data-v=\"Card\">Card</button><button type=\"button\" data-v=\"Later\">Later</button></div>\n    </div>\n    <div id=\"cashW\">\n     <label for=\"tend\">Cash received</label>\n     <input id=\"tend\" type=\"number\" inputmode=\"decimal\" min=\"0\" placeholder=\"Amount given\">\n     <div class=\"seg\" id=\"quick\" style=\"margin-top:8px\"></div>\n    </div>\n   </div>\n  </div>\n  <div class=\"cFoot\">\n   <div class=\"tot\" id=\"tot\"></div>\n   <div class=\"change\" id=\"chg\"></div>\n   <button class=\"pri big\" id=\"place\" type=\"button\">Place order</button>\n  </div>\n </aside>\n <button id=\"cartBar\" type=\"button\" hidden><span id=\"cbN\"></span><b id=\"cbT\"></b></button>\n</section>\n\n<!-- LIVE -->\n<section id=\"v-live\" hidden>\n <div class=\"head\"><div><div class=\"hand\">fire up the stove</div><h2>Kitchen board</h2></div><span class=\"note\" id=\"liveNote\"></span></div>\n <div class=\"empty\" id=\"calm\" hidden>No open orders. New ones appear here by themselves.</div>\n <div class=\"board\" id=\"board\">\n  <div class=\"col\"><h3>New <span id=\"cNew\">0</span></h3><div id=\"kNew\"></div></div>\n  <div class=\"col\"><h3>Preparing <span id=\"cPrep\">0</span></h3><div id=\"kPrep\"></div></div>\n  <div class=\"col\"><h3>Ready <span id=\"cReady\">0</span></h3><div id=\"kReady\"></div></div>\n </div>\n</section>\n\n<!-- SALES -->\n<section id=\"v-sales\" hidden>\n <div class=\"head\"><div><div class=\"hand\" id=\"salesDate\"></div><h2 id=\"salesTitle\">Today's sales</h2></div><input id=\"sDay\" type=\"date\" style=\"max-width:180px\" aria-label=\"Day\"></div>\n <div class=\"stats k\" id=\"kpis\"></div>\n <div class=\"grid2\">\n  <div class=\"gc\">\n   <div class=\"panel\"><h3>Busy hours</h3><div class=\"hours\" id=\"hours\"></div><div class=\"hl\" id=\"hoursL\"></div></div>\n   <div class=\"panel\"><h3>Last 14 days</h3><div class=\"bars\" id=\"days\"></div></div>\n  </div>\n  <div class=\"gc\">\n   <div class=\"panel\"><h3>Best sellers</h3><div class=\"bars\" id=\"top\"></div></div>\n   <div class=\"panel\"><h3>How people paid</h3><div class=\"bars\" id=\"pays\"></div><h3 style=\"margin-top:18px\">Order types</h3><div class=\"bars\" id=\"types\"></div></div>\n   <div class=\"panel\"><h3>This month</h3><div class=\"stats\" id=\"month\"></div></div>\n  </div>\n </div>\n <div class=\"panel\" style=\"margin-top:12px\"><details style=\"border:0;padding:0\"><summary>Daily report to copy and send</summary><pre class=\"rcpt\" id=\"rep\" style=\"background:var(--soft)\"></pre><button class=\"teal\" id=\"copyRep\" type=\"button\">Copy report</button></details></div>\n</section>\n\n<!-- HISTORY -->\n<section id=\"v-history\" hidden>\n <div class=\"head\"><div><div class=\"hand\">every ticket, kept</div><h2>Orders</h2></div><span class=\"note\">Every order is also saved in the Google Sheet.</span></div>\n <div class=\"filters\">\n  <div><label for=\"fRange\">When</label><select id=\"fRange\"><option value=\"today\">Today</option><option value=\"yday\">Yesterday</option><option value=\"7\">Last 7 days</option><option value=\"month\">This month</option><option value=\"all\">Last 45 days</option><option value=\"day\">Pick a day</option></select></div>\n  <div id=\"fDayW\" hidden><label for=\"fDay\">Day</label><input id=\"fDay\" type=\"date\"></div>\n  <div><label for=\"fStatus\">Show</label><select id=\"fStatus\"><option value=\"\">All orders</option><option value=\"open\">Still open</option><option value=\"unpaid\">Unpaid</option><option value=\"Done\">Done</option><option value=\"Cancelled\">Cancelled</option></select></div>\n  <div style=\"flex:2 1 200px\"><label for=\"fq\">Search</label><input id=\"fq\" type=\"search\" placeholder=\"Name, table, dish, order no.\"></div>\n </div>\n <div class=\"sum\" id=\"hSum\"></div>\n <div class=\"olist\" id=\"olist\"></div>\n</section>\n\n<!-- MENU -->\n<section id=\"v-menu\" hidden>\n <div class=\"head\"><div><div class=\"hand\">what's cooking</div><h2>Menu &amp; settings</h2></div><button class=\"pri\" id=\"addItem\" type=\"button\">+ Add dish</button></div>\n <p class=\"note\">Switch a dish off when it is sold out. Add what each dish costs you and Sales shows your profit.</p>\n <div class=\"bar\" style=\"position:static;margin:0;padding:0\"><input id=\"mfind\" type=\"search\" placeholder=\"Find a dish to edit\" aria-label=\"Find a dish to edit\"><div class=\"chips\" id=\"mcats\"></div></div>\n <div id=\"mlist\"></div>\n <div class=\"panel\" style=\"margin-top:22px\">\n  <h3>Cafe settings</h3>\n  <div class=\"two\">\n   <div><label for=\"cfName\">Cafe name</label><input id=\"cfName\"></div>\n   <div><label for=\"cfCur\">Currency</label><input id=\"cfCur\"></div>\n  </div>\n  <div style=\"margin-top:10px\"><label for=\"cfAddr\">Address on receipts</label><input id=\"cfAddr\"></div>\n  <div style=\"margin-top:10px\"><label for=\"cfFoot\">Receipt message</label><input id=\"cfFoot\"></div>\n  <div style=\"margin-top:10px\"><label for=\"cfStaff\">Staff names (comma separated)</label><input id=\"cfStaff\" placeholder=\"e.g. Anna, Ben\"></div>\n  <button class=\"teal\" id=\"cfSave\" type=\"button\" style=\"margin-top:12px\">Save settings</button>\n  <button class=\"ghost\" id=\"signOut\" type=\"button\" style=\"margin-top:12px\">Sign out on this device</button>\n </div>\n</section>\n</main>\n\n<div id=\"scrim\"></div>\n<div class=\"modal\" id=\"mItem\" hidden><div>\n <h3 id=\"miTitle\">Add dish</h3>\n <div style=\"display:grid;gap:10px;margin-top:12px\">\n  <div><label for=\"miName\">Dish name</label><input id=\"miName\" autocomplete=\"off\"></div>\n  <div class=\"two\"><div><label for=\"miCat\">Category</label><input id=\"miCat\" list=\"catList\" autocomplete=\"off\"></div><div><label for=\"miPrice\">Price</label><input id=\"miPrice\" type=\"number\" inputmode=\"decimal\" min=\"0\"></div></div>\n  <datalist id=\"catList\"></datalist>\n  <div class=\"two\"><div><label for=\"miCost\">Cost (optional)</label><input id=\"miCost\" type=\"number\" inputmode=\"decimal\" min=\"0\"></div><div><label for=\"miDesc\">Short note</label><input id=\"miDesc\" placeholder=\"e.g. 500 g\" autocomplete=\"off\"></div></div>\n  <label class=\"switch\"><input type=\"checkbox\" id=\"miOn\" checked> Available today</label>\n </div>\n <div class=\"row\" style=\"margin-top:16px\"><button class=\"pri\" id=\"miSave\" type=\"button\">Save dish</button><button class=\"sec\" data-close type=\"button\">Cancel</button><button class=\"del\" id=\"miDel\" type=\"button\">Delete</button></div>\n</div></div>\n<div class=\"modal\" id=\"mOrder\" hidden><div id=\"moBody\"></div></div>\n<div id=\"toast\" role=\"status\" aria-live=\"polite\"></div>\n\n<script>\n{\nconst $=i=>document.getElementById(i);\nconst esc=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));\nconst pad=n=>String(n).padStart(2,'0');\nconst dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());\nconst TZ='Asia/Manila',KEEP=45;\nconst today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());\nconst hourOf=ts=>+new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',hourCycle:'h23'}).format(new Date(ts));\nconst addDays=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return dstr(new Date(y,m-1,d+n))};\nconst nice=(s,o={day:'numeric',month:'short'})=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,o)};\nconst tm=ts=>new Date(ts).toLocaleTimeString(undefined,{timeZone:TZ,hour:'numeric',minute:'2-digit'});\nconst num=v=>{const x=parseFloat(v);return isFinite(x)?x:0};\nconst r2=v=>Math.round(v*100)/100;\nconst store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};\nasync function copy(t,msg){try{await navigator.clipboard.writeText(t);toast(msg);return}catch{}\n const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();toast(ok?msg:'Copy was blocked, select the text and copy it by hand')}\n\nlet menu=[],orders=[],ready=false;\nlet cfg={name:'Mondays Cafe',cur:'₱',addr:'Bakakeng Central, Baguio City',foot:\"The only Monday you'll look forward to!\",staff:''};\nconst money=v=>cfg.cur+r2(v).toLocaleString(undefined,{minimumFractionDigits:r2(v)%1?2:0,maximumFractionDigits:2});\nconst toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)};\nconst banner=t=>{$('banner').hidden=!t;$('banner').textContent=t||''};\nconst live=o=>o.status!=='Cancelled';\nconst OPEN=['New','Preparing','Ready'];\n\n/* ---------- routing ---------- */\nconst views=['order','live','sales','history','menu'];\nlet view='order';\nfunction go(v){view=views.includes(v)?v:'order';\n views.forEach(x=>$('v-'+x).hidden=x!==view);\n document.querySelectorAll('#tabs button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.v===view));\n document.body.classList.remove('cartOpen');scrollTo(0,0);renderView()}\nfunction renderView(){({order:renderPOS,live:renderLive,sales:renderSales,history:renderHistory,menu:renderMenu})[view]();renderBadge()}\n$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){go(b.dataset.v);if(b.dataset.v==='live')sync()}};\n\n/* ---------- cart ---------- */\nlet cart={lines:[],type:'Dine-in',disc:'none',pay:'Cash'};\nlet cat='All',mcat='All';\n/* small drawings: the drink or topping takes its colour from the name */\nconst TINT=[[/ube/i,'#8E6BBF'],[/matcha/i,'#86A84F'],[/strawberry|pink/i,'#E8879B'],[/blue/i,'#6A83CC'],[/red /i,'#D5443F'],[/mango|passion/i,'#F3A32F'],[/banana|yema/i,'#F0CF62'],[/lemon/i,'#E9C23F'],[/white/i,'#E6CFA8'],[/chai/i,'#C68B50'],[/caramel|biscoff/i,'#B8743A'],[/latte|cappuccino/i,'#B98B5E'],[/choco|mocha|cookies/i,'#5E3525'],[/americano|root beer|soft|affogato/i,'#43241A']];\nconst DRAW={\n mug:c=>`<path d=\"M33 21h3a5.500 5.500 0 0 1 0 11h-4\" fill=\"none\" stroke=\"#7A1230\" stroke-width=\"3\"/><path d=\"M8 18h26v12a10 10 0 0 1-10 10h-6A10 10 0 0 1 8 30z\" fill=\"#7A1230\"/><ellipse cx=\"21\" cy=\"18\" rx=\"13\" ry=\"4.500\" fill=\"${c}\"/><path d=\"M16 10q-2-3 0-6M25 10q-2-3 0-6\" fill=\"none\" stroke=\"#c9a98c\" stroke-width=\"2.500\" stroke-linecap=\"round\"/>`,\n glass:c=>`<path d=\"M27 14l4-11h5\" fill=\"none\" stroke=\"#7A1230\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M11 12h26l-3 28a4 4 0 0 1-4 3.500H18a4 4 0 0 1-4-3.500z\" fill=\"#fff\"/><path d=\"M12.500 19h23l-2.300 20a3 3 0 0 1-3 2.700H17.800a3 3 0 0 1-3-2.700z\" fill=\"${c}\"/><rect x=\"17\" y=\"21\" width=\"7\" height=\"7\" rx=\"1.500\" fill=\"#fff\" opacity=\".6\" transform=\"rotate(12 20 24)\"/><rect x=\"25\" y=\"26\" width=\"7\" height=\"7\" rx=\"1.500\" fill=\"#fff\" opacity=\".5\" transform=\"rotate(-10 28 29)\"/>`,\n shake:c=>`<path d=\"M28 12l3-9\" stroke=\"#357069\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M12 19h24l-4 21a4 4 0 0 1-4 3h-8a4 4 0 0 1-4-3z\" fill=\"${c}\"/><path d=\"M10 20a6 6 0 0 1 5-8 9 9 0 0 1 17-1 6 6 0 0 1 6 9z\" fill=\"#fff\"/><circle cx=\"21\" cy=\"7\" r=\"3.500\" fill=\"#D5443F\"/>`,\n donut:c=>`<circle cx=\"24\" cy=\"24\" r=\"19\" fill=\"#D99B52\"/><path d=\"M24 7a17 17 0 1 0 0 33c3 0 4-3 7-4s5-1 7-5A17 17 0 0 0 24 7z\" fill=\"${c}\"/><circle cx=\"24\" cy=\"24\" r=\"6.500\" fill=\"#F6E9D2\"/><path d=\"M14 17l3 2M30 13l-2 3M34 24h-4M15 30l3-2M26 34l1-3\" stroke=\"#F2B544\" stroke-width=\"2.500\" stroke-linecap=\"round\"/>`,\n waffle:c=>`<rect x=\"7\" y=\"7\" width=\"34\" height=\"34\" rx=\"8\" fill=\"#D99B52\"/><path d=\"M18 8v32M30 8v32M8 18h32M8 30h32\" stroke=\"#A9682C\" stroke-width=\"3\"/><path d=\"M14 13q10-6 20 1 4 6-1 9-3 2-3 6t-4 1-6-3-7-4-3-7z\" fill=\"${c}\"/>`,\n cake:()=>`<path d=\"M6 22l18-9 18 9-18 9z\" fill=\"#F0C05A\"/><path d=\"M6 22l18 9v10L6 32z\" fill=\"#C98532\"/><path d=\"M42 22l-18 9v10l18-9z\" fill=\"#B06F26\"/><ellipse cx=\"24\" cy=\"21\" rx=\"5\" ry=\"2.500\" fill=\"#fff3d6\"/>`,\n rice:()=>`<path d=\"M9 25q2-14 15-14t15 14z\" fill=\"#F2B544\"/><path d=\"M15 20l3-2M23 16l3 1M31 20l-2-2M21 22l3-1\" stroke=\"#fff6df\" stroke-width=\"2.500\" stroke-linecap=\"round\"/><path d=\"M28 17q5-5 7 1t-5 6z\" fill=\"#A9562C\"/><path d=\"M5 25h38a19 16 0 0 1-12 15H17A19 16 0 0 1 5 25z\" fill=\"#7A1230\"/>`,\n fries:()=>`<path d=\"M14 24V8h4v16M20 24V5h4v19M26 24V7h4v17M32 24l2-14 4 1-3 13\" fill=\"#F2B544\" stroke=\"#d99a2b\"/><path d=\"M10 20q14 7 28 0l-4 23H14z\" fill=\"#B3261E\"/><circle cx=\"24\" cy=\"33\" r=\"4.500\" fill=\"#F6E9D2\"/>`,\n wrap:()=>`<path d=\"M14 20q-3-9 5-12t16 3 3 12z\" fill=\"#86A84F\"/><circle cx=\"21\" cy=\"14\" r=\"4\" fill=\"#8a5a2b\"/><circle cx=\"30\" cy=\"15\" r=\"4\" fill=\"#D5443F\"/><path d=\"M11 18l27 5-9 20q-6 2-9-2z\" fill=\"#E9C98F\"/><path d=\"M12 24l19 14-2 5q-6 2-9-2z\" fill=\"#357069\"/>`,\n plate:()=>`<circle cx=\"24\" cy=\"24\" r=\"18\" fill=\"#fff\"/><circle cx=\"24\" cy=\"24\" r=\"11\" fill=\"#F2B544\"/>`};\nfunction kind(m){const t=m.name+' '+m.cat;return /milkshake|float|affogato/i.test(t)?'shake':/donut/i.test(t)?'donut':/waffle/i.test(t)?'waffle':/biryani|rice/i.test(t)?'rice':/fries|snack/i.test(t)?'fries':/falafel|wrap|shawarma/i.test(t)?'wrap':/iced|lemon|refresher|soft|juice|soda/i.test(t)?'glass':/coffee|tea|latte|hot|drink|choco/i.test(t)?'mug':/basbousa|sweet|cake|dessert/i.test(t)?'cake':'plate'}\nfunction pic(m){const c=(TINT.find(x=>x[0].test(m.name))||[0,'#C68B50'])[1];return `<span class=\"ic\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\">${DRAW[kind(m)](c)}</svg></span>`}\nconst MUST=/\\s*·?\\s*must-try/i;\nfunction flag(m){return MUST.test(m.desc||'')?'<span class=\"star\">★ Must-try</span>':/^new$/i.test(m.desc||'')?'<span class=\"star\">New</span>':''}\nconst about=m=>/^new$/i.test(m.desc||'')?'':String(m.desc||'').replace(MUST,'');\nconst qtyOf=m=>cart.lines.find(l=>l.id===m.id)?.qty||0;\nfunction chips(el,active){const cats=['All',...new Set(menu.map(m=>m.cat||'Other'))];el.innerHTML=cats.map(c=>`<button type=\"button\" data-c=\"${esc(c)}\" aria-pressed=\"${c===active}\">${esc(c)}</button>`).join('');return cats}\nfunction tileHtml(m){const n=qtyOf(m);return `<button type=\"button\" class=\"tile${n?' in':''}${m.on===false?' out':''}\" data-id=\"${esc(m.id)}\">${flag(m)}<span class=\"hd\">${pic(m)}<span><b>${esc(m.name)}</b><small>${esc(m.on===false?'Sold out':about(m))}</small></span></span><span class=\"ft\"><span class=\"pr\">${esc(money(m.price))}</span><span class=\"plus\">${n||'+'}</span></span></button>`}\nfunction duoHtml(base,hot,ice){const o=(m,t)=>{const n=qtyOf(m);return `<button type=\"button\" class=\"opt${n?' in':''}${m.on===false?' out':''}\" data-id=\"${esc(m.id)}\" aria-label=\"${esc(m.name)}, ${esc(money(m.price))}\">${t} ${esc(m.on===false?'sold out':about(m))}<span>${esc(money(m.price))}</span>${n?`<em>${n}</em>`:''}</button>`};\n return `<div class=\"tile duo${qtyOf(hot)||qtyOf(ice)?' in':''}\">${flag(hot)}<span class=\"hd\">${pic(hot)}<b>${esc(base)}</b></span><span class=\"ft\">${o(hot,'Hot')}${o(ice,'Iced')}</span></div>`}\nfunction shelf(list){const used=new Set();return list.map(m=>{if(used.has(m.id))return'';const h=/^(hot|iced) (.+)/i.exec(m.name);\n  if(h){const isHot=/hot/i.test(h[1]),other=menu.find(x=>x.cat===m.cat&&x.name.toLowerCase()===((isHot?'iced ':'hot ')+h[2]).toLowerCase());if(other){used.add(other.id);return isHot?duoHtml(h[2],m,other):duoHtml(h[2],other,m)}}\n  return tileHtml(m)}).join('')}\nfunction calc(){const sub=cart.lines.reduce((s,l)=>s+l.price*l.qty,0);\n let d=0;if(cart.disc==='senior')d=sub*.2;else if(cart.disc==='pct10')d=sub*.1;else if(cart.disc==='custom')d=Math.min(sub,num($('discAmt').value));\n const fee=cart.type==='Delivery'?num($('fee').value):0;const total=r2(Math.max(0,sub-d+fee));\n const tend=num($('tend').value);return{sub:r2(sub),disc:r2(d),fee,total,tend,change:r2(tend-total)}}\nfunction setSeg(id,v){document.querySelectorAll('#'+id+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}\nlet orderId='',placing=false;\nconst FIELDS=['table','cust','phone','fee','discAmt','onote','tend'];\nfunction save(){orderId='';store.set('mc-cart',JSON.stringify({cart,f:Object.fromEntries(FIELDS.map(i=>[i,$(i).value]))}))}\nfunction renderPOS(){if(!chips($('cats'),cat).includes(cat)){cat='All';chips($('cats'),cat)}\n const q=$('find').value.trim().toLowerCase();\n const list=menu.filter(m=>q?(m.name+' '+m.cat).toLowerCase().includes(q):cat==='All'||(m.cat||'Other')===cat);\n const cats=[...new Set(list.map(m=>m.cat||'Other'))];\n $('tiles').innerHTML=cats.length?cats.map(c=>`<div><h3 class=\"catH\">${esc(c)}</h3><div class=\"tg\">${shelf(list.filter(m=>(m.cat||'Other')===c))}</div></div>`).join('')\n :`<div class=\"empty\" style=\"margin-top:14px\">${menu.length?'Nothing on the menu matches that.':ready?'Your menu is empty. Add dishes in <b>Menu</b>.':'Loading the menu…'}</div>`;\n renderCart()}\nfunction renderCart(){const c=calc();\n $('lines').innerHTML=cart.lines.length?cart.lines.map((l,i)=>`<div class=\"line\"><div class=\"nm\">${esc(l.name)}<small>${esc(money(l.price))} each</small></div><div class=\"step\"><button type=\"button\" data-d=\"-1\" data-i=\"${i}\" aria-label=\"One less ${esc(l.name)}\">−</button><span>${l.qty}</span><button type=\"button\" data-d=\"1\" data-i=\"${i}\" aria-label=\"One more ${esc(l.name)}\">+</button></div><div class=\"amt\">${esc(money(l.price*l.qty))}</div></div>`).join(''):`<div class=\"blank\"><svg viewBox=\"0 0 48 48\" aria-hidden=\"true\">${DRAW.mug('#B98B5E')}</svg>Tap something on the menu to start an order.</div>`;\n setSeg('otype',cart.type);setSeg('disc',cart.disc);setSeg('pay',cart.pay);\n $('delivW').hidden=cart.type!=='Delivery';$('tableL').textContent=cart.type==='Dine-in'?'Table':'Pickup name / ref';\n $('discAmt').hidden=cart.disc!=='custom';$('discL').textContent=({none:'',senior:'Senior/PWD 20%',pct10:'10%',custom:'Amount'})[cart.disc]+(c.disc?' · −'+money(c.disc):'');$('noteL').textContent=$('onote').value;$('dDisc').classList.toggle('on',cart.disc!=='none');$('dNote').classList.toggle('on',!!$('onote').value);$('cashW').hidden=cart.pay!=='Cash';\n $('tot').innerHTML=`${c.disc||c.fee?`<div><span>Subtotal</span><span>${esc(money(c.sub))}</span></div>`:''}${c.disc?`<div><span>Discount</span><span>− ${esc(money(c.disc))}</span></div>`:''}${c.fee?`<div><span>Delivery</span><span>${esc(money(c.fee))}</span></div>`:''}<div class=\"grand\"><span>Total</span><span>${esc(money(c.total))}</span></div>`;\n const qs=[...new Set([c.total,...[100,200,500,1000].filter(v=>v>c.total)].filter(v=>v>0))].slice(0,4);\n $('quick').innerHTML=qs.map(v=>`<button type=\"button\" data-t=\"${v}\">${v===c.total?'Exact':esc(money(v))}</button>`).join('');\n const ch=$('chg');ch.hidden=cart.pay!=='Cash'||!c.tend;ch.className='change'+(c.change<0?' short':'');ch.innerHTML=c.change<0?`<span>Still short</span><span>${esc(money(-c.change))}</span>`:`<span>Change</span><span>${esc(money(c.change))}</span>`;\n const n=cart.lines.reduce((s,l)=>s+l.qty,0);$('place').disabled=!n;$('cart').classList.toggle('none',!n);document.body.classList.toggle('hasCart',!!n);if(!n)document.body.classList.remove('cartOpen');\n $('place').textContent=n?(cart.pay==='Later'?'Place order · pay later':'Place order · '+money(c.total)):'Place order';\n $('cartBar').hidden=!n;$('cbN').textContent='View order · '+n+(n>1?' items':' item');$('cbT').textContent=money(c.total);if(placing){$('place').disabled=true;$('place').textContent='Saving…'}}\n$('cats').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.c;$('find').value='';renderPOS();scrollTo(0,0)}};\n$('find').oninput=renderPOS;\n$('tiles').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;const m=menu.find(x=>x.id===b.dataset.id);if(!m)return;if(m.on===false){toast(m.name+' is sold out');return}\n const l=cart.lines.find(x=>x.id===m.id);if(l)l.qty++;else cart.lines.push({id:m.id,name:m.name,price:num(m.price),qty:1});renderPOS();save()};\n$('lines').onclick=e=>{const b=e.target.closest('button[data-d]');if(!b)return;const l=cart.lines[b.dataset.i];l.qty+=+b.dataset.d;if(l.qty<=0)cart.lines.splice(b.dataset.i,1);renderPOS();save()};\nfor(const[id,k]of[['otype','type'],['disc','disc'],['pay','pay']])$(id).onclick=e=>{const b=e.target.closest('button');if(b){cart[k]=b.dataset.v;renderCart();save();if(k==='pay'&&b.dataset.v==='Cash')showCash();if(k==='disc'&&b.dataset.v==='custom')$('discAmt').focus()}};\n$('quick').onclick=e=>{const b=e.target.closest('button');if(b){$('tend').value=b.dataset.t;renderCart();save();showCash()}};\n['fee','discAmt','tend'].forEach(i=>$(i).addEventListener('input',()=>{renderCart();save();if(i==='tend')showCash()}));\nfunction showCash(){$('cashW').scrollIntoView({block:'nearest'})}\n['table','cust','phone','onote'].forEach(i=>$(i).addEventListener('input',()=>{$('noteL').textContent=$('onote').value;save()}));\n$('cartBar').onclick=()=>document.body.classList.add('cartOpen');\n$('closeCart').onclick=$('scrim').onclick=()=>document.body.classList.remove('cartOpen');\nfunction clearCart(){cart={lines:[],type:cart.type,disc:'none',pay:'Cash'};['table','cust','phone','discAmt','onote','tend'].forEach(i=>$(i).value='');$('fee').value=0;$('dDisc').open=$('dNote').open=false;renderPOS();save()}\nlet clearArm=0;$('clearCart').onclick=()=>{if(!cart.lines.length)return;if(Date.now()-clearArm>3000){clearArm=Date.now();$('clearCart').textContent='Tap again to clear';setTimeout(()=>$('clearCart').textContent='Clear',3000);return}clearCart()};\n$('place').onclick=async()=>{if(!cart.lines.length||placing)return;const c=calc();\n if(cart.pay==='Cash'&&c.tend&&c.change<0){toast('Cash received is less than the total');return}\n orderId=orderId||'o'+Date.now().toString(36)+Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>(b%36).toString(36)).join('');\n const sent={id:orderId,items:cart.lines.map(l=>({id:l.id,qty:l.qty})),type:cart.type,table:$('table').value,customer:$('cust').value,phone:$('phone').value,note:$('onote').value,\n  disc:cart.disc,discAmt:num($('discAmt').value),fee:c.fee,total:c.total,method:cart.pay==='Later'?'':cart.pay,tendered:c.tend,by:$('who').value||''};\n placing=true;$('cart').inert=true;$('tiles').inert=true;renderCart();\n try{const o=await call('placeOrder',sent,60000);placing=false;merge([o]);clearCart();document.body.classList.remove('cartOpen');openOrder(o,true);toast('Order saved')}\n catch(e){placing=false;toast(e.net?'No reply from the Sheet. Tap Place order again, it will not be doubled.':e.message);if(e.code==='PRICE')sync(true)}\n $('cart').inert=false;$('tiles').inert=false;renderView()};\n\n/* ---------- order modal ---------- */\nlet openId=null;\nfunction receipt(o){const L=[cfg.name.toUpperCase(),cfg.addr,'',`Order #${pad(o.no)} · ${o.type}${o.table?' · '+o.table:''}`,`${nice(o.date,{day:'numeric',month:'short',year:'numeric'})} ${tm(o.ts)}${o.by?' · '+o.by:''}`,o.customer?'For: '+o.customer:'','-'.repeat(30),\n ...o.items.map(i=>`${i.qty} x ${i.name}`.padEnd(22)+money(i.qty*i.price).padStart(8)),'-'.repeat(30),'Subtotal'.padEnd(22)+money(o.subtotal).padStart(8),\n o.discount?((o.discType==='senior'?'Senior/PWD':'Discount').padEnd(22)+('-'+money(o.discount)).padStart(8)):'',o.fee?'Delivery'.padEnd(22)+money(o.fee).padStart(8):'','TOTAL'.padEnd(22)+money(o.total).padStart(8),\n o.paid?`Paid by ${o.method}`+(o.method==='Cash'&&o.tendered?` ${money(o.tendered)}, change ${money(o.change)}`:''):'NOT YET PAID','',cfg.foot];return L.filter((x,i)=>x!==''||i===2||i===L.length-2).join('\\n')}\nfunction openOrder(o,fresh){openId=o.id;const m=$('mOrder');m.hidden=false;drawOrder(o,fresh)}\nfunction drawOrder(o,fresh){const nexts={New:'Start preparing',Preparing:'Mark ready',Ready:'Served / picked up'};\n $('moBody').innerHTML=`${fresh?`<div class=\"done\"><div class=\"hand\" style=\"font-size:26px;color:var(--ttext)\">order placed!</div><div class=\"f\">#${pad(o.no)}</div>${o.paid&&o.method==='Cash'&&o.change?`<div class=\"change\" style=\"margin:10px 0\"><span>Give change</span><span>${esc(money(o.change))}</span></div>`:''}</div>`:`<h3>Order #${pad(o.no)}</h3><p class=\"note\">${esc(nice(o.date,{weekday:'short',day:'numeric',month:'short'}))}, ${esc(tm(o.ts))} · <span class=\"st ${esc(o.status)}\">${esc(o.status)}</span>${o.paid?'':' · <span class=\"tag unpaid\">Unpaid</span>'}</p>`}\n <pre class=\"rcpt\">${esc(receipt(o))}</pre>${o.note?`<p><b>Kitchen note:</b> ${esc(o.note)}</p>`:''}\n <div class=\"row\">${fresh?`<button class=\"pri\" data-a=\"new\" type=\"button\">Next order</button>`:''}${nexts[o.status]?`<button class=\"teal\" data-a=\"next\" type=\"button\">${nexts[o.status]}</button>`:''}${!o.paid&&o.status!=='Cancelled'?`<button class=\"sunb\" data-a=\"pay\" type=\"button\">Take payment</button>`:''}<button class=\"sec\" data-a=\"copy\" type=\"button\">Copy receipt</button></div>\n <div id=\"payPick\" class=\"seg\" hidden style=\"margin-top:10px\">${['Cash','GCash','Maya','Card'].map(p=>`<button type=\"button\" data-p=\"${p}\">${p}</button>`).join('')}</div>\n ${fresh?'':`<div class=\"row\" style=\"margin-top:10px\">${o.status!=='Cancelled'?`<button class=\"ghost\" data-a=\"cancel\" type=\"button\">Cancel order</button>`:`<button class=\"ghost\" data-a=\"reopen\" type=\"button\">Restore order</button>`}<button class=\"sec\" data-close type=\"button\">Close</button></div>`}`}\nconst saving=new Set();\nasync function upd(id,patch,msg){const o=orders.find(x=>x.id===id);if(!o)return;if(saving.has(id)){toast('Still saving, one moment');return}\n const before={...o};saving.add(id);Object.assign(o,patch);refresh();\n try{const n=await call('updateOrder',{id,...(patch.paid?{method:patch.method}:{status:patch.status})});saving.delete(id);merge([n]);if(msg)toast(msg)}\n catch(e){saving.delete(id);Object.assign(o,before);toast(e.net?'Could not reach the Sheet, try again':e.message)}\n refresh()}\nconst nextSt={New:'Preparing',Preparing:'Ready',Ready:'Done'};\n$('mOrder').onclick=async e=>{const m=$('mOrder');if(e.target===m||e.target.closest('[data-close]')){m.hidden=true;openId=null;return}\n const o=orders.find(x=>x.id===openId);const b=e.target.closest('button');if(!b)return;\n if(b.dataset.a==='new'){m.hidden=true;openId=null;go('order');return}\n if(!o)return;\n if(b.dataset.a==='copy'){copy(receipt(o),'Receipt copied')}\n if(b.dataset.a==='next')upd(o.id,{status:nextSt[o.status]},'#'+pad(o.no)+' → '+nextSt[o.status]);\n if(b.dataset.a==='pay')$('payPick').hidden=false;\n if(b.dataset.p)upd(o.id,{paid:true,method:b.dataset.p,tendered:b.dataset.p==='Cash'?o.total:0,change:0},'Paid by '+b.dataset.p);\n if(b.dataset.a==='cancel')upd(o.id,{status:'Cancelled'},'Order cancelled');\n if(b.dataset.a==='reopen')upd(o.id,{status:'Done'},'Order restored');};\n\n/* ---------- live board ---------- */\nfunction ticket(o){const age=Math.floor((Date.now()-o.ts)/60000);const nx={New:['Start','teal'],Preparing:['Ready','pri'],Ready:['Served','sunb']}[o.status];\n return `<div class=\"tk ${esc(o.status)}\"><div class=\"top\"><span class=\"no\">#${pad(o.no)}</span><span class=\"age${age>=20&&o.status!=='Ready'?' late':''}\" data-ts=\"${o.ts}\">${age<1?'just now':age+' min'}</span></div>\n <div><span class=\"tag\">${esc(o.type)}${o.table?' · '+esc(o.table):''}</span> ${o.customer?`<span class=\"tag\">${esc(o.customer)}</span>`:''} ${o.paid?'':'<span class=\"tag unpaid\">Unpaid</span>'}</div>\n <ul>${o.items.map(i=>`<li><b>${esc(i.qty)}×</b> ${esc(i.name)}</li>`).join('')}</ul>${o.note?`<p class=\"kn\">${esc(o.note)}</p>`:''}\n <div class=\"acts\"><button class=\"${nx[1]}\" data-go=\"${esc(o.id)}\" type=\"button\">${nx[0]}</button><button class=\"sec\" data-open=\"${esc(o.id)}\" type=\"button\">Details</button></div></div>`}\nfunction renderLive(){const op=orders.filter(o=>OPEN.includes(o.status)).sort((a,b)=>a.ts-b.ts);\n for(const[s,el,c]of[['New','kNew','cNew'],['Preparing','kPrep','cPrep'],['Ready','kReady','cReady']]){const L=op.filter(o=>o.status===s);$(c).textContent=L.length;$(el).innerHTML=L.map(ticket).join('')||'<p class=\"note\" style=\"padding:0 14px\">Nothing here.</p>'}\n $('calm').hidden=op.length>0;$('board').hidden=!op.length;$('liveNote').textContent=op.length?'Oldest first. Tickets past 20 minutes turn red.':''}\nfunction renderBadge(){const n=orders.filter(o=>o.status==='New').length;$('liveN').hidden=!n;$('liveN').textContent=n}\n$('v-live').onclick=e=>{const b=e.target.closest('button');if(!b)return;const o=orders.find(x=>x.id===(b.dataset.go||b.dataset.open));if(!o)return;\n if(b.dataset.open)openOrder(o);else upd(o.id,{status:nextSt[o.status]},'#'+pad(o.no)+' → '+nextSt[o.status])};\nconst ageTimer=setInterval(()=>{if(view!=='live')return;document.querySelectorAll('.age[data-ts]').forEach(e=>{const a=Math.floor((Date.now()-e.dataset.ts)/60000);e.textContent=a<1?'just now':a+' min'})},30000);\n\n/* ---------- sales ---------- */\nfunction bars(el,list,fmt){const m=Math.max(1,...list.map(x=>x.v));el.innerHTML=list.length?list.map(x=>`<div class=\"${x.cls||''}\"><span>${esc(x.k)}</span><i style=\"width:${(x.v/m*100).toFixed(1)}%\"></i><b>${esc(fmt(x))}</b></div>`).join(''):'<p class=\"note\">No sales yet.</p>'}\nconst sumOf=L=>L.reduce((s,o)=>s+o.total,0);\nconst costOf=o=>o.items.reduce((s,i)=>{const m=menu.find(x=>x.id===i.id);return s+num(i.cost||m?.cost)*num(i.qty)},0);\nlet autoDay='';\nfunction renderSales(){const t=today();if($('sDay').value===autoDay&&autoDay!==t)autoDay=$('sDay').value=t;const d=$('sDay').value||t,y=addDays(d,-1);\n const D=orders.filter(o=>o.date===d&&live(o)),Y=orders.filter(o=>o.date===y&&live(o));const s=sumOf(D),ys=sumOf(Y),ch=ys?(s-ys)/ys*100:null;\n $('salesTitle').textContent=d===t?\"Today's sales\":'Sales for '+nice(d);const oldest=addDays(t,1-KEEP);$('salesDate').textContent=d<oldest?'Older days are in the Google Sheet, Summary tab':nice(d,{weekday:'long',day:'numeric',month:'long'});\n const unpaid=D.filter(o=>!o.paid);const hasCost=D.length>0&&D.every(o=>o.items.every(i=>num(i.cost)||num(menu.find(x=>x.id===i.id)?.cost)));\n const prof=D.reduce((a,o)=>a+o.total-o.fee-costOf(o),0);\n const K=[['hero','Sales',money(s),ch==null?(ys?'':'No sales the day before'):`<span class=\"${ch>=0?'up':'down'}\">${ch>=0?'▲':'▼'} ${Math.abs(ch).toFixed(0)}%</span> vs ${esc(money(ys))} the day before`],\n  ['','Orders',D.length,D.length?'Average '+esc(money(s/D.length)):'—'],\n  ['','Collected',money(sumOf(D.filter(o=>o.paid))),unpaid.length?`<span class=\"down\">${unpaid.length} unpaid · ${esc(money(sumOf(unpaid)))}</span>`:'Everything paid'],\n  ['','Dishes sold',D.reduce((a,o)=>a+o.items.reduce((b,i)=>b+num(i.qty),0),0),hasCost?'Profit about '+esc(money(prof)):'Add every dish\\'s cost in Menu to see profit'],\n  ['','Discounts',money(D.reduce((a,o)=>a+o.discount,0)),D.filter(o=>o.discType==='senior').length+' senior/PWD']];\n $('kpis').innerHTML=K.map(([c,a,b,n])=>`<div class=\"stat ${c}\"><small>${esc(a)}</small><div class=\"v\">${esc(b)}</div><small>${n}</small></div>`).join('');\n const H=Array(24).fill(0);D.forEach(o=>H[hourOf(o.ts)]+=o.total);\n let a=H.findIndex(v=>v),b=23-[...H].reverse().findIndex(v=>v);if(a<0){a=11;b=21}a=Math.min(a,11);b=Math.max(b,20);const mx=Math.max(1,...H),pk=H.indexOf(Math.max(...H));\n const hl=h=>(h%12||12)+(h<12?'a':'p');\n $('hours').innerHTML=H.slice(a,b+1).map((v,i)=>`<div class=\"${a+i===pk&&v?'pk':''}\" title=\"${hl(a+i)}: ${esc(money(v))}\"><i style=\"height:${(v/mx*100).toFixed(1)}%\"></i></div>`).join('');\n $('hoursL').innerHTML=H.slice(a,b+1).map((v,i)=>`<span>${(a+i)%2?'':hl(a+i)}</span>`).join('');\n const P={};D.forEach(o=>o.items.forEach(i=>{const k=i.name;P[k]=P[k]||{q:0,v:0};P[k].q+=num(i.qty);P[k].v+=num(i.qty)*num(i.price)}));\n bars($('top'),Object.entries(P).sort((x,z)=>z[1].q-x[1].q).slice(0,8).map(([k,v])=>({k,v:v.q,amt:v.v})),x=>x.v+' · '+money(x.amt));\n bars($('days'),Array.from({length:14},(_,i)=>{const dd=addDays(t,-i);return{k:nice(dd,{weekday:'short',day:'numeric'}),v:sumOf(orders.filter(o=>o.date===dd&&live(o))),cls:dd===d?'today':''}}),x=>money(x.v));\n const py={};D.forEach(o=>{const k=o.paid?o.method:'Unpaid';py[k]=(py[k]||0)+o.total});bars($('pays'),Object.entries(py).sort((x,z)=>z[1]-x[1]).map(([k,v])=>({k,v})),x=>money(x.v));\n const ty={};D.forEach(o=>ty[o.type]=(ty[o.type]||0)+1);bars($('types'),Object.entries(ty).map(([k,v])=>({k,v})),x=>x.v+' orders');\n const M=orders.filter(o=>o.date.slice(0,7)===d.slice(0,7)&&live(o)),days=new Set(M.map(o=>o.date)).size;\n const best=[...new Set(M.map(o=>o.date))].map(x=>[x,sumOf(M.filter(o=>o.date===x))]).sort((p,q)=>q[1]-p[1])[0];\n $('month').innerHTML=[['Month sales',money(sumOf(M))],['Orders',M.length],['Daily average',money(days?sumOf(M)/days:0)],['Best day',best?nice(best[0])+' · '+money(best[1]):'—']].map(([k,v])=>`<div class=\"stat\"><small>${esc(k)}</small><div class=\"v\" style=\"font-size:22px\">${esc(v)}</div></div>`).join('');\n if(d.slice(0,7)+'-01'<oldest)$('month').innerHTML='<p class=\"note\">This month is too old to load in full here. See the Summary tab in the Google Sheet.</p>';\n $('rep').textContent=report(d)}\nfunction report(d){const A=orders.filter(o=>o.date===d),D=A.filter(live);const s=sumOf(D);const P={};D.forEach(o=>o.items.forEach(i=>P[i.name]=(P[i.name]||0)+num(i.qty)));const py={};D.filter(o=>o.paid).forEach(o=>py[o.method]=(py[o.method]||0)+o.total);\n return `${cfg.name} — sales report\n${nice(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}\n\nTotal sales: ${money(s)}\nOrders: ${D.length}${A.length-D.length?` (${A.length-D.length} cancelled)`:''}\nAverage order: ${money(D.length?s/D.length:0)}\nCollected: ${money(sumOf(D.filter(o=>o.paid)))}\nUnpaid: ${money(sumOf(D.filter(o=>!o.paid)))}\nDiscounts: ${money(D.reduce((a,o)=>a+o.discount,0))}\n\nDishes sold\n${Object.entries(P).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`• ${k}: ${v}`).join('\\n')||'• none'}\n\nPayments\n${Object.entries(py).map(([k,v])=>`• ${k}: ${money(v)}`).join('\\n')||'• none'}`}\n$('sDay').oninput=renderSales;\n$('copyRep').onclick=()=>copy($('rep').textContent,'Report copied');\n\n/* ---------- history ---------- */\nfunction inRange(o){const r=$('fRange').value,t=today();return r==='all'||(r==='today'?o.date===t:r==='yday'?o.date===addDays(t,-1):r==='month'?o.date.slice(0,7)===t.slice(0,7):r==='day'?o.date===($('fDay').value||t):o.date>addDays(t,-r))}\nfunction filtered(){const s=$('fStatus').value,q=$('fq').value.trim().toLowerCase().replace(/^#/,'');\n return orders.filter(o=>inRange(o)&&(!s||(s==='open'?OPEN.includes(o.status):s==='unpaid'?!o.paid&&live(o):o.status===s))&&(!q||[pad(o.no),o.customer,o.table,o.phone,o.note,o.by,...o.items.map(i=>i.name)].join(' ').toLowerCase().includes(q)))}\nfunction renderHistory(){$('fDayW').hidden=$('fRange').value!=='day';const L=filtered(),V=L.filter(live);\n $('hSum').textContent=`${L.length} orders · ${money(sumOf(V))} sales · ${money(sumOf(V.filter(o=>!o.paid)))} unpaid`;\n $('olist').innerHTML=L.length?L.map(o=>`<button class=\"orow\" type=\"button\" data-id=\"${esc(o.id)}\"><span class=\"no\">#${pad(o.no)}</span><span><b>${esc(o.customer||o.table||o.type)}</b> <span class=\"st ${esc(o.status)}\">${esc(o.status)}</span>${o.paid?'':' <span class=\"tag unpaid\">Unpaid</span>'}<span class=\"it\" style=\"display:block\">${esc(o.items.map(i=>i.qty+'× '+i.name).join(', '))}</span></span><span class=\"r\"><b>${esc(money(o.total))}</b><span class=\"note\">${esc(o.date===today()?tm(o.ts):nice(o.date))}</span></span></button>`).join(''):'<div class=\"empty\">No orders here.</div>'}\n['fRange','fStatus','fq','fDay'].forEach(i=>$(i).addEventListener('input',renderHistory));\n$('olist').onclick=e=>{const b=e.target.closest('.orow');const o=b&&orders.find(x=>x.id===b.dataset.id);if(o)openOrder(o)};\n\n/* ---------- menu admin ---------- */\nlet editItem=null;\nfunction renderMenu(){const cats=[...new Set(menu.map(m=>m.cat||'Other'))];\n if(!chips($('mcats'),mcat).includes(mcat)){mcat='All';chips($('mcats'),mcat)}\n const q=$('mfind').value.trim().toLowerCase(),L=menu.filter(m=>q?(m.name+' '+m.cat).toLowerCase().includes(q):mcat==='All'||(m.cat||'Other')===mcat);\n $('mlist').innerHTML=L.length?cats.filter(c=>L.some(m=>(m.cat||'Other')===c)).map(c=>`<h3 class=\"catH\">${esc(c)}</h3><div class=\"mg\">`+L.filter(m=>(m.cat||'Other')===c).map(m=>`<div class=\"mrow\">${pic(m)}<div><div class=\"p\">${esc(m.name)}</div><div class=\"note\">${esc(money(m.price))}${num(m.cost)?' · cost '+esc(money(m.cost)):''}${m.desc?' · '+esc(m.desc):''}</div></div><label class=\"switch\"><input type=\"checkbox\" role=\"switch\" aria-label=\"${esc(m.name)} available\" data-on=\"${esc(m.id)}\"${m.on!==false?' checked':''}>${m.on===false?'<span class=\"sl\">Sold out</span>':''}</label><button class=\"sec sm\" data-ed=\"${esc(m.id)}\" type=\"button\">Edit</button></div>`).join('')+'</div>').join(''):`<div class=\"empty\" style=\"margin-top:14px\">${menu.length?'Nothing on the menu matches that.':'No dishes yet. Tap <b>+ Add dish</b>.'}</div>`;\n $('catList').innerHTML=cats.map(c=>`<option value=\"${esc(c)}\">`).join('');}\nfunction itemModal(m){editItem=m||null;$('miTitle').textContent=m?'Edit dish':'Add dish';$('miName').value=m?.name||'';$('miCat').value=m?.cat||'';$('miPrice').value=m?.price??'';$('miCost').value=m?.cost||'';$('miDesc').value=m?.desc||'';$('miOn').checked=m?m.on!==false:true;$('miDel').hidden=!m;$('miDel').textContent='Delete';$('mItem').hidden=false;$('miName').focus()}\n$('addItem').onclick=()=>itemModal();\n$('mfind').oninput=renderMenu;\n$('mcats').onclick=e=>{const b=e.target.closest('button');if(b){mcat=b.dataset.c;$('mfind').value='';renderMenu()}};\n$('mlist').onclick=e=>{const b=e.target.closest('[data-ed]');if(b)itemModal(menu.find(m=>m.id===b.dataset.ed))};\n$('mlist').onchange=e=>{const id=e.target.dataset.on;const on=e.target.checked;if(id)call('saveDish',{id,on,onlyAvailability:true}).then(r=>{setMenu(r.menu);toast(on?'Back on the menu':'Marked sold out')}).catch(x=>{toast(x.net?'Could not reach the Sheet, try again':x.message);renderView()})};\n$('mItem').onclick=async e=>{if(e.target===$('mItem')||e.target.closest('[data-close]')){$('mItem').hidden=true;return}\n if(e.target.id==='miSave'){const name=$('miName').value.trim();if(!name){toast('Give the dish a name');return}\n  await busy(e.target,'Saving…',async()=>{const r=await call('saveDish',{id:editItem?.id||'',name,cat:$('miCat').value,price:num($('miPrice').value),cost:num($('miCost').value),desc:$('miDesc').value,on:$('miOn').checked});setMenu(r.menu);$('mItem').hidden=true;toast('Saved '+name)})}\n if(e.target.id==='miDel'&&editItem){if(e.target.textContent==='Delete'){e.target.textContent='Tap again to delete';return}\n  await busy(e.target,'Deleting…',async()=>{const r=await call('deleteDish',{id:editItem.id});setMenu(r.menu);$('mItem').hidden=true;toast('Deleted')})}};\nasync function busy(b,label,fn){const t=b.textContent;b.disabled=true;b.textContent=label;try{await fn()}catch(e){toast(e.net?'Could not reach the Sheet, try again':e.message)}b.disabled=false;b.textContent=t}\n$('cfSave').onclick=e=>busy(e.target,'Saving…',async()=>{const c={name:$('cfName').value.trim()||'Mondays Cafe',cur:$('cfCur').value.trim()||'₱',addr:$('cfAddr').value.trim(),foot:$('cfFoot').value.trim(),staff:$('cfStaff').value.trim()};await call('saveSettings',c);cfg=c;applyCfg();renderView();toast('Settings saved')});\naddEventListener('keydown',e=>{if(e.key==='Escape'){$('mItem').hidden=true;$('mOrder').hidden=true;openId=null;document.body.classList.remove('cartOpen')}});\n\n/* ---------- staff picker ---------- */\nfunction applyCfg(){for(const[k,id]of[['name','cfName'],['cur','cfCur'],['addr','cfAddr'],['foot','cfFoot'],['staff','cfStaff']])if(document.activeElement!==$(id))$(id).value=cfg[k]||'';\n $('cafeName').textContent=cfg.name;const names=String(cfg.staff||'').split(',').map(s=>s.trim()).filter(Boolean);const cur=$('who').value||store.get('mc-who')||'';\n $('who').innerHTML='<option value=\"\">Staff</option>'+names.map(n=>`<option${n===cur?' selected':''}>${esc(n)}</option>`).join('');$('who').hidden=!names.length}\n$('who').onchange=()=>store.set('mc-who',$('who').value);\n\n/* ---------- talking to the Google Sheet ---------- */\nlet token=store.get('mc-token')||'',rev='',since=0,lastFull=0,timer=0,syncing=false,again=false,misses=0;\nconst call=(name,args={},ms=30000)=>new Promise((res,rej)=>{const tk=token,t=setTimeout(()=>rej({net:true}),ms);\n google.script.run.withSuccessHandler(s=>{clearTimeout(t);let r;try{r=JSON.parse(s)}catch{rej({net:true});return}\n   if(r.ok){res(r.data);return}\n   if(r.code==='AUTH'&&tk===token)signOut(r.error);\n   rej({message:r.error,code:r.code})})\n  .withFailureHandler(()=>{clearTimeout(t);rej({net:true})}).api(name,tk,JSON.stringify(args))});\nfunction refresh(){if(openId&&!$('mOrder').hidden){const o=orders.find(x=>x.id===openId);if(o)drawOrder(o,!!$('moBody').querySelector('.done'))}renderView()}\nfunction merge(list){const m=new Map(orders.map(o=>[o.id,o]));list.forEach(o=>{const h=m.get(o.id);if(!saving.has(o.id)&&(!h||o.updated>=h.updated))m.set(o.id,o)});orders=[...m.values()].sort((a,b)=>b.ts-a.ts)}\nfunction setMenu(list){menu=list;ready=true;\n cart.lines=cart.lines.filter(l=>menu.some(m=>m.id===l.id));\n cart.lines.forEach(l=>{const m=menu.find(x=>x.id===l.id);l.name=m.name;l.price=m.price});renderView()}\nasync function sync(full){if(!token)return;if(syncing){again=again||!!full;return}\n clearTimeout(timer);syncing=true;const tk=token,all=full===true||!since||Date.now()-lastFull>600000;\n try{const r=await call('state',all?{}:{rev,since});if(tk===token){misses=0;\n   if(!r.same){rev=r.rev;since=r.since;const c={...r.cfg,cur:r.cfg.cur||'₱',name:r.cfg.name||'Mondays Cafe'},newCfg=JSON.stringify(c)!==JSON.stringify(cfg);cfg=c;\n    if(r.full){lastFull=Date.now();orders=orders.filter(o=>saving.has(o.id))}\n    merge(r.orders);if(newCfg)applyCfg();setMenu(r.menu);refresh()}\n   $('sync').textContent='Live';$('sync').classList.add('ok');banner('')}}\n catch(e){if(tk===token){misses++;$('sync').textContent='Reconnecting…';$('sync').classList.remove('ok');if(misses>2)banner(e.net?'Cannot reach the Google Sheet. Check the internet connection.':e.message)}}\n syncing=false;if(again){again=false;sync(true);return}\n if(token&&!document.hidden)timer=setTimeout(sync,misses?Math.min(60000,5000*2**misses):view==='live'?5000:10000)}\ndocument.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});\naddEventListener('online',()=>sync());\n\n/* ---------- sign in ---------- */\nfunction showLogin(msg){$('login').hidden=false;$('pinMsg').textContent=msg||'';$('pin').value='';$('pin').focus()}\nfunction signOut(msg){token='';store.set('mc-token','');clearTimeout(timer);orders=[];menu=[];rev='';since=0;ready=false;$('mOrder').hidden=true;$('mItem').hidden=true;openId=null;renderView();showLogin(msg)}\n$('signOut').onclick=()=>signOut('');\n$('loginForm').onsubmit=async e=>{e.preventDefault();const b=$('pinGo');b.disabled=true;b.textContent='Opening…';$('pinMsg').textContent='';\n try{const r=await call('login',{pin:$('pin').value});token=r.token;store.set('mc-token',token);$('login').hidden=true;$('pin').value='';sync(true)}\n catch(x){$('pinMsg').textContent=x.net?'No reply. Check the internet and try again.':x.message;$('pin').select()}\n b.disabled=false;b.textContent='Open'};\n\ntry{const d=JSON.parse(store.get('mc-cart')||'null');if(d?.cart?.lines){cart=d.cart;for(const k of FIELDS)if(d.f?.[k]!=null)$(k).value=d.f[k]}}catch{}\napplyCfg();go('order');if(token)sync(true);else showLogin();\n}\n</script>\n</body>\n</html>\n";
