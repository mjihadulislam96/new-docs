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
  ['Chicken Biryani', 'Rice meals', 210, '', ''],
  ['Beef Biryani', 'Rice meals', 270, '', ''],
  ['Animal Fries', 'Snacks', 169, '', '500 g'],
  ['Falafel', 'Wraps', 149, '', ''],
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
const PAGE_ = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<title>Mondays Cafe orders</title>\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link href=\"https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Fraunces:opsz,wght@9..144,700;9..144,900&display=swap\" rel=\"stylesheet\">\n<style>\n:root{color-scheme:light dark;\n--bg:light-dark(#FBF4E8,#170a0f);--card:light-dark(#fff,#24121a);--soft:light-dark(#F3E6CE,#2f1922);--ink:light-dark(#2A1018,#F6E9D2);--mute:light-dark(#6b4c55,#c7aeb5);--line:light-dark(#e6d6bb,#43262f);\n--maroon:#7A1230;--mtext:light-dark(#7A1230,#f2a0b6);--teal:#3F7F78;--ttext:light-dark(#2f6b64,#7CC4BB);--sun:#F2B544;--cream:#F6E9D2;--red:light-dark(#b3261e,#ff8a80)}\n*{box-sizing:border-box;min-width:0}\n[hidden]{display:none!important}\nbody{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 \"DM Sans\",system-ui,sans-serif;overflow-x:clip;padding-bottom:84px}\nh1,h2,h3,.f{font-family:Fraunces,Georgia,serif;font-weight:900;line-height:1.05;margin:0}\n.hand{font-family:Caveat,cursive;font-weight:700}\nbutton,input,select,textarea{font:inherit;color:inherit}\nbutton{cursor:pointer;border:0;background:none;min-height:44px;border-radius:12px;padding:10px 16px;font-weight:700}\n:focus-visible{outline:3px solid var(--sun);outline-offset:2px}\ninput,select,textarea{font-size:16px;width:100%;min-height:44px;padding:10px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card)}\ntextarea{min-height:60px;resize:vertical}\nlabel{font-size:13px;font-weight:700;color:var(--mute);display:block;margin-bottom:4px}\n.scroll{overflow-x:auto}\n.wrap{max-width:1240px;margin:0 auto;padding:0 16px}\n\n/* header */\nheader{background:var(--maroon);color:var(--cream);border-bottom:5px solid var(--sun)}\nheader .wrap{display:flex;align-items:center;gap:12px;padding-block:12px}\nheader h1{font-size:clamp(22px,5vw,30px);letter-spacing:.5px}\nheader .hand{color:var(--sun);font-size:20px;line-height:1}\n#sync{margin-inline-start:auto;font-size:13px;background:rgba(0,0,0,.2);padding:4px 10px;border-radius:99px;white-space:nowrap}\n#sync.ok::before{content:\"● \";color:#7CC4BB}\n#who{background:rgba(0,0,0,.2);color:var(--cream);border:0;min-height:36px;width:auto;max-width:130px;font-size:14px;padding:4px 10px}\n\n/* nav: bottom bar on phones, top row on wide */\nnav{position:fixed;inset:auto 0 0 0;z-index:20;background:var(--card);border-top:1.5px solid var(--line);display:grid;grid-template-columns:repeat(5,minmax(0,1fr));padding-bottom:env(safe-area-inset-bottom)}\nnav button{border-radius:0;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px 10px;text-decoration:none;color:var(--mute);font-size:12px;font-weight:700;position:relative}\nnav svg{width:24px;height:24px}\nnav button[aria-current]{color:var(--mtext)}\nnav button[aria-current]::before{content:\"\";position:absolute;top:0;left:25%;right:25%;height:3px;background:var(--sun);border-radius:0 0 3px 3px}\nnav .badge{position:absolute;top:4px;left:calc(50% + 6px);background:var(--sun);color:#2A1018;font-size:11px;min-width:18px;height:18px;border-radius:9px;padding:0 5px;line-height:18px}\n@media(min-width:900px){body{padding-bottom:0}nav{position:sticky;top:0;inset:auto;display:flex;justify-content:center;gap:6px;border:0;border-bottom:1.5px solid var(--line);padding:0}nav button{flex-direction:row;gap:8px;font-size:15px;padding:14px 18px}nav svg{width:20px;height:20px}nav button[aria-current]::before{top:auto;bottom:0;left:12px;right:12px;border-radius:3px 3px 0 0}nav .badge{position:static}}\n\nmain.wrap{padding-block:18px 30px}\nsection[hidden]{display:none}\n.head{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:10px;margin-bottom:14px}\n.head h2{font-size:clamp(28px,6vw,40px);color:var(--mtext)}\n.head .hand{font-size:22px;color:var(--ttext)}\n\n/* buttons */\n.pri{background:var(--maroon);color:var(--cream)}\n.sec{background:var(--soft)}\n.teal{background:var(--teal);color:#fff}\n.sunb{background:var(--sun);color:#2A1018}\n.ghost{border:1.5px solid var(--line)}\n.del{color:var(--red)}\n.sm{min-height:36px;padding:6px 12px;font-size:14px}\n.big{width:100%;min-height:56px;font-size:18px;border-radius:14px}\nbutton:disabled{opacity:.45;cursor:default}\n.seg{display:flex;flex-wrap:wrap;gap:6px}\n.seg button{background:var(--soft);font-weight:700;flex:1 1 auto}\n.seg button[aria-pressed=true]{background:var(--maroon);color:var(--cream)}\n.chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;margin-bottom:10px}\n@media(min-width:900px){.chips{flex-wrap:wrap}}\n.chips button{flex:none;background:var(--card);border:1.5px solid var(--line);border-radius:99px;min-height:40px;padding:6px 16px}\n.chips button[aria-pressed=true]{background:var(--teal);border-color:var(--teal);color:#fff}\n\n/* POS */\n.pos{display:grid;gap:20px;grid-template-columns:minmax(0,1fr) 380px;align-items:start}\n.tiles{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}\n.tile{position:relative;text-align:start;background:var(--card);border:2px solid var(--line);border-radius:18px;padding:14px;min-height:118px;display:flex;flex-direction:column;gap:4px;box-shadow:4px 4px 0 var(--line);transition:transform .08s}\n.tile:active{transform:translate(2px,2px);box-shadow:2px 2px 0 var(--line)}\n.tile.in{border-color:var(--maroon);box-shadow:4px 4px 0 var(--teal)}\n.tile b{font-size:17px;line-height:1.2}\n.tile small{color:var(--ttext);font-weight:700}\n.tile .pr{margin-top:auto;font-family:Fraunces,serif;font-weight:900;font-size:22px;color:var(--mtext)}\n.tile .q{position:absolute;top:-8px;right:-8px;background:var(--sun);color:#2A1018;font-weight:700;min-width:30px;height:30px;border-radius:15px;display:grid;place-items:center;border:2px solid var(--card)}\n.tile.out{opacity:.45}\n.tile.out .pr::after{content:\" · sold out\";font:700 13px \"DM Sans\";color:var(--red)}\n.empty{background:var(--card);border:2px dashed var(--line);border-radius:18px;padding:28px;text-align:center;color:var(--mute)}\n\n.cart{background:var(--card);border-radius:20px;border:2px solid var(--line);padding:16px;position:sticky;top:70px;display:flex;flex-direction:column;gap:14px;max-height:calc(100vh - 90px);overflow:auto}\n.cart h3{font-size:24px;color:var(--mtext);display:flex;justify-content:space-between;align-items:center}\n.line{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:8px 0;border-bottom:1px dashed var(--line)}\n.line .nm{font-weight:700;line-height:1.25}.line .nm small{display:block;color:var(--mute);font-weight:500}\n.step{display:flex;align-items:center;background:var(--soft);border-radius:12px}\n.step button{min-height:40px;width:40px;padding:0;font-size:20px}\n.step span{min-width:26px;text-align:center;font-weight:700}\n.line .amt{font-weight:700;min-width:64px;text-align:end}\n.tot div{display:flex;justify-content:space-between;padding:3px 0}\n.tot .grand{font-family:Fraunces,serif;font-weight:900;font-size:30px;color:var(--mtext);border-top:2px solid var(--line);margin-top:6px;padding-top:8px}\n.change{background:var(--teal);color:#fff;border-radius:14px;padding:10px 14px;display:flex;justify-content:space-between;font-weight:700;font-size:18px}\n.change.short{background:var(--red)}\n.two{display:grid;gap:10px;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}\n#cartBar{display:none}\n@media(max-width:899px){\n .pos{grid-template-columns:minmax(0,1fr)}\n .cart{position:fixed;inset:auto 0 0 0;top:auto;z-index:30;border-radius:22px 22px 0 0;max-height:92vh;transform:translateY(105%);transition:transform .25s;border-bottom:0;padding-bottom:calc(16px + env(safe-area-inset-bottom))}\n body.cartOpen .cart{transform:none}\n body.cartOpen #scrim{display:block}\n #cartBar{display:flex;position:fixed;left:12px;right:12px;bottom:76px;z-index:19;background:var(--maroon);color:var(--cream);border-radius:16px;padding:12px 16px;min-height:58px;align-items:center;justify-content:space-between;box-shadow:0 6px 20px rgba(42,16,24,.3);font-size:17px}\n #cartBar[hidden]{display:none}\n #cartBar b{background:var(--sun);color:#2A1018;border-radius:10px;padding:4px 10px}\n .tiles{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}\n}\n@media(min-width:900px){#closeCart{display:none}}\n#scrim{display:none;position:fixed;inset:0;background:rgba(20,6,10,.5);z-index:25}\n\n/* sign in */\n#login{position:fixed;inset:0;z-index:100;background:var(--maroon);color:var(--cream);display:grid;place-items:center;padding:20px;overflow:auto}\n#login form{width:min(340px,100%);text-align:center;display:grid;gap:14px}\n#login h2{font-size:38px}#login .hand{color:var(--sun);font-size:26px}\n#login input{text-align:center;font-size:28px;letter-spacing:8px;background:#fff;color:#2A1018;min-height:60px}\n#login label{color:var(--cream);font-size:16px}\n#login p{margin:0;min-height:24px;font-weight:700;color:var(--sun)}\n\n/* live board */\n.board{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr))}\n@media(max-width:899px){.board{grid-template-columns:minmax(0,1fr)}}\n.col h3{font-size:20px;display:flex;gap:8px;align-items:center;margin-bottom:8px}\n.col h3 span{font:700 14px \"DM Sans\";background:var(--soft);border-radius:99px;padding:2px 10px}\n.tk{background:var(--card);border:2px solid var(--line);border-radius:16px;padding:12px 14px;margin-bottom:10px;border-inline-start:8px solid var(--sun)}\n.tk.Preparing{border-inline-start-color:var(--teal)}.tk.Ready{border-inline-start-color:var(--maroon)}\n.tk .top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}\n.tk .no{font-family:Fraunces,serif;font-weight:900;font-size:26px;color:var(--mtext)}\n.tk .age{font-size:13px;font-weight:700;color:var(--mute)}.tk .age.late{color:var(--red)}\n.tk ul{margin:6px 0 10px;padding:0;list-style:none}.tk li{padding:2px 0;font-size:17px}.tk li b{display:inline-block;min-width:30px}\n.tag{display:inline-block;font-size:12px;font-weight:700;border-radius:99px;padding:2px 9px;background:var(--soft)}\n.tag.unpaid{background:#ffe1dc;color:#8c1d12}\n.tk .acts{display:flex;gap:8px;flex-wrap:wrap}.tk .acts button{flex:1}\n\n/* stats */\n.stats{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr))}\n.stat{background:var(--card);border:2px solid var(--line);border-radius:18px;padding:14px 16px}\n.stat.hero{background:var(--maroon);color:var(--cream);border-color:var(--maroon)}\n.stat.hero small{color:#f3d9c7}\n.stat small{font-size:13px;font-weight:700;color:var(--mute)}\n.stat .v{font-family:Fraunces,serif;font-weight:900;font-size:clamp(26px,5vw,36px);line-height:1.1;margin:4px 0}\n.up{color:#2f8a5a}.down{color:var(--red)}.stat.hero .up{color:#9fe3b9}.stat.hero .down{color:#ffb4a8}\n.grid2{align-items:start;display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));margin-top:16px}\n.panel{background:var(--card);border:2px solid var(--line);border-radius:18px;padding:16px}\n.panel h3{font-size:20px;margin-bottom:12px;color:var(--mtext)}\n.hours{display:flex;align-items:end;gap:4px;height:150px;border-bottom:2px solid var(--line)}\n.hours div{flex:1;display:flex;flex-direction:column;justify-content:end;align-items:center;height:100%;font-size:11px;color:var(--mute)}\n.hours i{display:block;width:100%;background:var(--sun);border-radius:5px 5px 0 0;min-height:2px}\n.hours div.pk i{background:var(--maroon)}\n.hl{display:flex;gap:4px;font-size:11px;color:var(--mute)}.hl span{flex:1;text-align:center}\n.bars>div{display:grid;grid-template-columns:minmax(0,7.5em) minmax(0,1fr) auto;gap:10px;align-items:center;padding:5px 0;font-size:14px}\n.bars i{display:block;height:20px;background:var(--teal);border-radius:6px;min-width:3px}\n.bars .today i{background:var(--maroon)}\n.bars b{white-space:nowrap}\n\n/* history */\n.filters{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-bottom:10px}\n.filters>div{flex:1 1 140px}\n.sum{font-weight:700;color:var(--mute);margin:6px 0 12px}\n.olist{display:grid;gap:10px}\n.orow{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;background:var(--card);border:2px solid var(--line);border-radius:16px;padding:12px 14px;text-align:start;width:100%;font-weight:400}\n.orow .no{font-family:Fraunces,serif;font-weight:900;font-size:22px;color:var(--mtext);min-width:52px}\n.orow .it{color:var(--mute);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.orow .r{text-align:end}.orow .r b{display:block;font-size:17px}\n.st{font-size:12px;font-weight:700;border-radius:99px;padding:2px 9px}\n.st.New{background:#fff0c9;color:#6b4a00}.st.Preparing{background:#d3efeb;color:#1f5a53}.st.Ready{background:#f6d6df;color:#7A1230}.st.Done{background:#dff1e4;color:#1d5e33}.st.Cancelled{background:#eee;color:#666;text-decoration:line-through}\n\n/* menu admin */\n.mrow{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:10px 0;border-bottom:1px dashed var(--line)}\n.mrow .p{font-weight:700}\n.cat{font-size:20px;color:var(--ttext);margin:18px 0 4px}\n.switch{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:var(--mute)}\n.switch input{width:22px;min-height:22px;height:22px;accent-color:var(--teal)}\n\n/* drawer / modal */\n.modal{position:fixed;inset:0;z-index:40;display:grid;place-items:end center;background:rgba(20,6,10,.5)}\n.modal[hidden]{display:none}\n.modal>div{background:var(--bg);width:min(560px,100%);max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom))}\n@media(min-width:700px){.modal{place-items:center}.modal>div{border-radius:22px}}\n.modal h3{font-size:28px;color:var(--mtext)}\n.rcpt{background:var(--card);border-radius:14px;padding:14px;white-space:pre-wrap;font:14px/1.5 ui-monospace,Menlo,monospace;margin:12px 0}\n.row{display:flex;flex-wrap:wrap;gap:8px}\n.row>button{flex:1 1 auto}\n.note{font-size:13px;color:var(--mute)}\n#toast{position:fixed;left:50%;top:84px;transform:translate(-50%,-20px);background:var(--ink);color:var(--bg);padding:12px 20px;border-radius:14px;opacity:0;transition:.2s;pointer-events:none;z-index:60;font-weight:700;max-width:90vw;text-align:center}\n#toast.on{opacity:1;transform:translate(-50%,0)}\n#banner{background:var(--sun);color:#2A1018;padding:10px 16px;font-size:14px;font-weight:700;text-align:center}\n#banner[hidden]{display:none}\n.done{text-align:center;padding:10px 0}\n.done .f{font-size:64px;color:var(--mtext)}\n@media(prefers-reduced-motion:reduce){*{transition:none!important}}\n</style>\n</head>\n<body>\n<div id=\"login\" hidden><form id=\"loginForm\">\n <svg width=\"150\" height=\"128\" viewBox=\"0 0 200 170\" aria-hidden=\"true\" style=\"justify-self:center\"><circle cx=\"100\" cy=\"38\" r=\"24\" fill=\"#F2B544\"/><path d=\"M20 140 L62 70 L100 118 L138 70 L180 140\" fill=\"none\" stroke=\"#F6E9D2\" stroke-width=\"14\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M40 158 q15 -10 30 0 t30 0 t30 0 t30 0\" fill=\"none\" stroke=\"#7CC4BB\" stroke-width=\"6\" stroke-linecap=\"round\"/></svg>\n <div><h2>Mondays Cafe</h2><div class=\"hand\">order desk</div></div>\n <div><label for=\"pin\">Enter the cafe PIN</label><input id=\"pin\" type=\"password\" inputmode=\"numeric\" autocomplete=\"current-password\" required></div>\n <button class=\"sunb big\" id=\"pinGo\" type=\"submit\">Open</button>\n <p id=\"pinMsg\" role=\"alert\"></p>\n</form></div>\n<header><div class=\"wrap\">\n <svg width=\"46\" height=\"40\" viewBox=\"0 0 200 170\" aria-hidden=\"true\"><circle cx=\"100\" cy=\"38\" r=\"24\" fill=\"#F2B544\"/><path d=\"M20 140 L62 70 L100 118 L138 70 L180 140\" fill=\"none\" stroke=\"#F6E9D2\" stroke-width=\"16\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M40 158 q15 -10 30 0 t30 0 t30 0 t30 0\" fill=\"none\" stroke=\"#7CC4BB\" stroke-width=\"8\" stroke-linecap=\"round\"/></svg>\n <div><h1 id=\"cafeName\">Mondays Cafe</h1><div class=\"hand\">order desk</div></div>\n <span id=\"sync\">Connecting…</span>\n <select id=\"who\" aria-label=\"Who is taking orders\"></select>\n</div></header>\n<nav id=\"tabs\">\n <button type=\"button\" data-v=\"order\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z\"/><path d=\"M17 10h1.5a2.5 2.5 0 0 1 0 5H17\"/><path d=\"M8 3v2M12 3v2\"/></svg>Order</button>\n <button type=\"button\" data-v=\"live\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"5\" height=\"16\" rx=\"1.5\"/><rect x=\"10\" y=\"4\" width=\"5\" height=\"11\" rx=\"1.5\"/><rect x=\"17\" y=\"4\" width=\"4\" height=\"7\" rx=\"1.5\"/></svg>Kitchen<span class=\"badge\" id=\"liveN\" hidden></span></button>\n <button type=\"button\" data-v=\"sales\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20V10M10 20V4M16 20v-7M22 20H2\"/></svg>Sales</button>\n <button type=\"button\" data-v=\"history\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3h12v18l-3-2-3 2-3-2-3 2z\"/><path d=\"M9 8h6M9 12h6\"/></svg>Orders</button>\n <button type=\"button\" data-v=\"menu\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 3v8a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2.5 1-4 3.5-4 7v3h4\"/></svg>Menu</button>\n</nav>\n<div id=\"banner\" hidden></div>\n\n<main class=\"wrap\">\n<!-- ORDER -->\n<section id=\"v-order\">\n <div class=\"pos\">\n  <div>\n   <div class=\"head\"><div><div class=\"hand\">what are we making?</div><h2>New order</h2></div><input id=\"find\" type=\"search\" placeholder=\"Find a dish\" style=\"max-width:220px\" aria-label=\"Find a dish\"></div>\n   <div class=\"chips\" id=\"cats\"></div>\n   <div class=\"tiles\" id=\"tiles\"></div>\n  </div>\n  <aside class=\"cart\" id=\"cart\" aria-label=\"Current order\">\n   <h3>This order <button class=\"sm sec\" id=\"closeCart\" type=\"button\" aria-label=\"Close order\">Close</button></h3>\n   <div id=\"lines\"></div>\n   <div>\n    <label>Order type</label>\n    <div class=\"seg\" id=\"otype\"><button type=\"button\" data-v=\"Dine-in\">Dine-in</button><button type=\"button\" data-v=\"Takeout\">Takeout</button><button type=\"button\" data-v=\"Delivery\">Delivery</button></div>\n   </div>\n   <div class=\"two\">\n    <div><label for=\"table\" id=\"tableL\">Table</label><input id=\"table\" autocomplete=\"off\"></div>\n    <div><label for=\"cust\">Customer name</label><input id=\"cust\" autocomplete=\"off\"></div>\n   </div>\n   <div id=\"delivW\" class=\"two\" hidden>\n    <div><label for=\"phone\">Phone</label><input id=\"phone\" inputmode=\"tel\" autocomplete=\"off\"></div>\n    <div><label for=\"fee\">Delivery fee</label><input id=\"fee\" type=\"number\" inputmode=\"decimal\" min=\"0\" value=\"0\"></div>\n   </div>\n   <div>\n    <label>Discount</label>\n    <div class=\"seg\" id=\"disc\"><button type=\"button\" data-v=\"none\">None</button><button type=\"button\" data-v=\"senior\">Senior/PWD 20%</button><button type=\"button\" data-v=\"pct10\">10%</button><button type=\"button\" data-v=\"custom\">Amount</button></div>\n    <input id=\"discAmt\" type=\"number\" inputmode=\"decimal\" min=\"0\" placeholder=\"Discount amount\" hidden style=\"margin-top:8px\" aria-label=\"Discount amount\">\n   </div>\n   <div><label for=\"onote\">Kitchen note</label><input id=\"onote\" placeholder=\"e.g. less spicy, no onions\" autocomplete=\"off\"></div>\n   <div class=\"tot\" id=\"tot\"></div>\n   <div>\n    <label>Payment</label>\n    <div class=\"seg\" id=\"pay\"><button type=\"button\" data-v=\"Cash\">Cash</button><button type=\"button\" data-v=\"GCash\">GCash</button><button type=\"button\" data-v=\"Maya\">Maya</button><button type=\"button\" data-v=\"Card\">Card</button><button type=\"button\" data-v=\"Later\">Pay later</button></div>\n   </div>\n   <div id=\"cashW\">\n    <label for=\"tend\">Cash received</label>\n    <input id=\"tend\" type=\"number\" inputmode=\"decimal\" min=\"0\" placeholder=\"Amount given\">\n    <div class=\"seg\" id=\"quick\" style=\"margin-top:8px\"></div>\n    <div class=\"change\" id=\"chg\" style=\"margin-top:10px\"></div>\n   </div>\n   <button class=\"pri big\" id=\"place\" type=\"button\">Place order</button>\n   <button class=\"ghost sm\" id=\"clearCart\" type=\"button\">Clear order</button>\n  </aside>\n </div>\n <button id=\"cartBar\" type=\"button\" hidden><span id=\"cbN\"></span><b id=\"cbT\"></b></button>\n</section>\n\n<!-- LIVE -->\n<section id=\"v-live\" hidden>\n <div class=\"head\"><div><div class=\"hand\">fire up the stove</div><h2>Kitchen board</h2></div><span class=\"note\" id=\"liveNote\"></span></div>\n <div class=\"board\">\n  <div class=\"col\"><h3>New <span id=\"cNew\">0</span></h3><div id=\"kNew\"></div></div>\n  <div class=\"col\"><h3>Preparing <span id=\"cPrep\">0</span></h3><div id=\"kPrep\"></div></div>\n  <div class=\"col\"><h3>Ready <span id=\"cReady\">0</span></h3><div id=\"kReady\"></div></div>\n </div>\n</section>\n\n<!-- SALES -->\n<section id=\"v-sales\" hidden>\n <div class=\"head\"><div><div class=\"hand\" id=\"salesDate\"></div><h2 id=\"salesTitle\">Today's sales</h2></div><input id=\"sDay\" type=\"date\" style=\"max-width:180px\" aria-label=\"Day\"></div>\n <div class=\"stats\" id=\"kpis\"></div>\n <div class=\"grid2\">\n  <div class=\"panel\"><h3>Busy hours</h3><div class=\"hours\" id=\"hours\"></div><div class=\"hl\" id=\"hoursL\"></div></div>\n  <div class=\"panel\"><h3>Best sellers</h3><div class=\"bars\" id=\"top\"></div></div>\n  <div class=\"panel\"><h3>Last 14 days</h3><div class=\"bars\" id=\"days\"></div></div>\n  <div class=\"panel\"><h3>How people paid</h3><div class=\"bars\" id=\"pays\"></div><h3 style=\"margin-top:18px\">Order types</h3><div class=\"bars\" id=\"types\"></div></div>\n  <div class=\"panel\"><h3>This month</h3><div class=\"stats\" id=\"month\"></div></div>\n  <div class=\"panel\"><h3>Daily report</h3><p class=\"note\">For Google Docs, Messenger or email.</p><pre class=\"rcpt\" id=\"rep\"></pre><button class=\"teal\" id=\"copyRep\" type=\"button\">Copy report</button></div>\n </div>\n</section>\n\n<!-- HISTORY -->\n<section id=\"v-history\" hidden>\n <div class=\"head\"><div><div class=\"hand\">every ticket, kept</div><h2>Orders</h2></div><span class=\"note\">Every order is also saved in the Google Sheet.</span></div>\n <div class=\"filters\">\n  <div><label for=\"fRange\">When</label><select id=\"fRange\"><option value=\"today\">Today</option><option value=\"yday\">Yesterday</option><option value=\"7\">Last 7 days</option><option value=\"month\">This month</option><option value=\"all\">Last 45 days</option><option value=\"day\">Pick a day</option></select></div>\n  <div id=\"fDayW\" hidden><label for=\"fDay\">Day</label><input id=\"fDay\" type=\"date\"></div>\n  <div><label for=\"fStatus\">Show</label><select id=\"fStatus\"><option value=\"\">All orders</option><option value=\"open\">Still open</option><option value=\"unpaid\">Unpaid</option><option value=\"Done\">Done</option><option value=\"Cancelled\">Cancelled</option></select></div>\n  <div style=\"flex:2 1 200px\"><label for=\"fq\">Search</label><input id=\"fq\" type=\"search\" placeholder=\"Name, table, dish, order no.\"></div>\n </div>\n <div class=\"sum\" id=\"hSum\"></div>\n <div class=\"olist\" id=\"olist\"></div>\n</section>\n\n<!-- MENU -->\n<section id=\"v-menu\" hidden>\n <div class=\"head\"><div><div class=\"hand\">what's cooking</div><h2>Menu &amp; settings</h2></div><button class=\"pri\" id=\"addItem\" type=\"button\">+ Add dish</button></div>\n <p class=\"note\">Mark a dish sold out and it greys out on the order screen. Cost is optional: add it and Sales shows your profit.</p>\n <div id=\"mlist\"></div>\n <div class=\"panel\" style=\"margin-top:22px\">\n  <h3>Cafe settings</h3>\n  <div class=\"two\">\n   <div><label for=\"cfName\">Cafe name</label><input id=\"cfName\"></div>\n   <div><label for=\"cfCur\">Currency</label><input id=\"cfCur\"></div>\n  </div>\n  <div style=\"margin-top:10px\"><label for=\"cfAddr\">Address on receipts</label><input id=\"cfAddr\"></div>\n  <div style=\"margin-top:10px\"><label for=\"cfFoot\">Receipt message</label><input id=\"cfFoot\"></div>\n  <div style=\"margin-top:10px\"><label for=\"cfStaff\">Staff names (comma separated)</label><input id=\"cfStaff\" placeholder=\"e.g. Anna, Ben\"></div>\n  <button class=\"teal\" id=\"cfSave\" type=\"button\" style=\"margin-top:12px\">Save settings</button>\n  <button class=\"ghost\" id=\"signOut\" type=\"button\" style=\"margin-top:12px\">Sign out on this device</button>\n </div>\n</section>\n</main>\n\n<div id=\"scrim\"></div>\n<div class=\"modal\" id=\"mItem\" hidden><div>\n <h3 id=\"miTitle\">Add dish</h3>\n <div style=\"display:grid;gap:10px;margin-top:12px\">\n  <div><label for=\"miName\">Dish name</label><input id=\"miName\" autocomplete=\"off\"></div>\n  <div class=\"two\"><div><label for=\"miCat\">Category</label><input id=\"miCat\" list=\"catList\" autocomplete=\"off\"></div><div><label for=\"miPrice\">Price</label><input id=\"miPrice\" type=\"number\" inputmode=\"decimal\" min=\"0\"></div></div>\n  <datalist id=\"catList\"></datalist>\n  <div class=\"two\"><div><label for=\"miCost\">Cost (optional)</label><input id=\"miCost\" type=\"number\" inputmode=\"decimal\" min=\"0\"></div><div><label for=\"miDesc\">Short note</label><input id=\"miDesc\" placeholder=\"e.g. 500 g\" autocomplete=\"off\"></div></div>\n  <label class=\"switch\"><input type=\"checkbox\" id=\"miOn\" checked> Available today</label>\n </div>\n <div class=\"row\" style=\"margin-top:16px\"><button class=\"pri\" id=\"miSave\" type=\"button\">Save dish</button><button class=\"sec\" data-close type=\"button\">Cancel</button><button class=\"del\" id=\"miDel\" type=\"button\">Delete</button></div>\n</div></div>\n<div class=\"modal\" id=\"mOrder\" hidden><div id=\"moBody\"></div></div>\n<div id=\"toast\" role=\"status\" aria-live=\"polite\"></div>\n\n<script>\n{\nconst $=i=>document.getElementById(i);\nconst esc=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));\nconst pad=n=>String(n).padStart(2,'0');\nconst dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());\nconst TZ='Asia/Manila',KEEP=45;\nconst today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());\nconst hourOf=ts=>+new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',hourCycle:'h23'}).format(new Date(ts));\nconst addDays=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return dstr(new Date(y,m-1,d+n))};\nconst nice=(s,o={day:'numeric',month:'short'})=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,o)};\nconst tm=ts=>new Date(ts).toLocaleTimeString(undefined,{timeZone:TZ,hour:'numeric',minute:'2-digit'});\nconst num=v=>{const x=parseFloat(v);return isFinite(x)?x:0};\nconst r2=v=>Math.round(v*100)/100;\nconst store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};\nasync function copy(t,msg){try{await navigator.clipboard.writeText(t);toast(msg);return}catch{}\n const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();toast(ok?msg:'Copy was blocked, select the text and copy it by hand')}\n\nlet menu=[],orders=[],ready=false;\nlet cfg={name:'Mondays Cafe',cur:'₱',addr:'Bakakeng Central, Baguio City',foot:\"The only Monday you'll look forward to!\",staff:''};\nconst money=v=>cfg.cur+r2(v).toLocaleString(undefined,{minimumFractionDigits:r2(v)%1?2:0,maximumFractionDigits:2});\nconst toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)};\nconst banner=t=>{$('banner').hidden=!t;$('banner').textContent=t||''};\nconst live=o=>o.status!=='Cancelled';\nconst OPEN=['New','Preparing','Ready'];\n\n/* ---------- routing ---------- */\nconst views=['order','live','sales','history','menu'];\nlet view='order';\nfunction go(v){view=views.includes(v)?v:'order';\n views.forEach(x=>$('v-'+x).hidden=x!==view);\n document.querySelectorAll('#tabs button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.v===view));\n document.body.classList.remove('cartOpen');scrollTo(0,0);renderView()}\nfunction renderView(){({order:renderPOS,live:renderLive,sales:renderSales,history:renderHistory,menu:renderMenu})[view]();renderBadge()}\n$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){go(b.dataset.v);if(b.dataset.v==='live')sync()}};\n\n/* ---------- cart ---------- */\nlet cart={lines:[],type:'Dine-in',disc:'none',pay:'Cash'};\nlet cat='All';\nfunction calc(){const sub=cart.lines.reduce((s,l)=>s+l.price*l.qty,0);\n let d=0;if(cart.disc==='senior')d=sub*.2;else if(cart.disc==='pct10')d=sub*.1;else if(cart.disc==='custom')d=Math.min(sub,num($('discAmt').value));\n const fee=cart.type==='Delivery'?num($('fee').value):0;const total=r2(Math.max(0,sub-d+fee));\n const tend=num($('tend').value);return{sub:r2(sub),disc:r2(d),fee,total,tend,change:r2(tend-total)}}\nfunction setSeg(id,v){document.querySelectorAll('#'+id+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}\nlet orderId='',placing=false;\nconst FIELDS=['table','cust','phone','fee','discAmt','onote','tend'];\nfunction save(){orderId='';store.set('mc-cart',JSON.stringify({cart,f:Object.fromEntries(FIELDS.map(i=>[i,$(i).value]))}))}\nfunction renderPOS(){const cats=['All',...new Set(menu.map(m=>m.cat||'Other'))];if(!cats.includes(cat))cat='All';\n $('cats').innerHTML=cats.map(c=>`<button type=\"button\" data-c=\"${esc(c)}\" aria-pressed=\"${c===cat}\">${esc(c)}</button>`).join('');\n const q=$('find').value.trim().toLowerCase();\n const list=menu.filter(m=>(cat==='All'||(m.cat||'Other')===cat)&&(!q||m.name.toLowerCase().includes(q)));\n $('tiles').innerHTML=list.length?list.map(m=>{const n=cart.lines.find(l=>l.id===m.id)?.qty||0;return `<button type=\"button\" class=\"tile${n?' in':''}${m.on===false?' out':''}\" data-id=\"${esc(m.id)}\"${m.on===false?' aria-disabled=\"true\"':''}>${n?`<span class=\"q\">${n}</span>`:''}<b>${esc(m.name)}</b><small>${esc(m.desc||m.cat||'')}</small><span class=\"pr\">${esc(money(m.price))}</span></button>`}).join('')\n :`<div class=\"empty\">${menu.length?'No dish matches.':ready?'Your menu is empty. Add dishes in the <b>Menu</b> tab.':'Loading the menu…'}</div>`;\n renderCart()}\nfunction renderCart(){const c=calc();\n $('lines').innerHTML=cart.lines.length?cart.lines.map((l,i)=>`<div class=\"line\"><div class=\"nm\">${esc(l.name)}<small>${esc(money(l.price))} each</small></div><div class=\"step\"><button type=\"button\" data-d=\"-1\" data-i=\"${i}\" aria-label=\"One less ${esc(l.name)}\">−</button><span>${l.qty}</span><button type=\"button\" data-d=\"1\" data-i=\"${i}\" aria-label=\"One more ${esc(l.name)}\">+</button></div><div class=\"amt\">${esc(money(l.price*l.qty))}</div></div>`).join(''):'<p class=\"note\">Tap dishes on the menu to add them.</p>';\n setSeg('otype',cart.type);setSeg('disc',cart.disc);setSeg('pay',cart.pay);\n $('delivW').hidden=cart.type!=='Delivery';$('tableL').textContent=cart.type==='Dine-in'?'Table':'Pickup name / ref';\n $('discAmt').hidden=cart.disc!=='custom';$('cashW').hidden=cart.pay!=='Cash';\n $('tot').innerHTML=`<div><span>Subtotal</span><span>${esc(money(c.sub))}</span></div>${c.disc?`<div><span>Discount</span><span>− ${esc(money(c.disc))}</span></div>`:''}${c.fee?`<div><span>Delivery</span><span>${esc(money(c.fee))}</span></div>`:''}<div class=\"grand\"><span>Total</span><span>${esc(money(c.total))}</span></div>`;\n const qs=[...new Set([c.total,...[100,200,500,1000].filter(v=>v>c.total)].filter(v=>v>0))].slice(0,4);\n $('quick').innerHTML=qs.map(v=>`<button type=\"button\" data-t=\"${v}\">${v===c.total?'Exact':esc(money(v))}</button>`).join('');\n const ch=$('chg');ch.hidden=!c.tend;ch.className='change'+(c.change<0?' short':'');ch.innerHTML=c.change<0?`<span>Still short</span><span>${esc(money(-c.change))}</span>`:`<span>Change</span><span>${esc(money(c.change))}</span>`;\n const n=cart.lines.reduce((s,l)=>s+l.qty,0);$('place').disabled=!n;\n $('place').textContent=n?(cart.pay==='Later'?'Place order · pay later':'Place order · '+money(c.total)):'Place order';\n $('cartBar').hidden=!n;$('cbN').textContent=n+(n>1?' items':' item')+' · view order';$('cbT').textContent=money(c.total);if(placing){$('place').disabled=true;$('place').textContent='Saving…'}}\n$('cats').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.c;renderPOS()}};\n$('find').oninput=renderPOS;\n$('tiles').onclick=e=>{const b=e.target.closest('.tile');if(!b)return;const m=menu.find(x=>x.id===b.dataset.id);if(!m)return;if(m.on===false){toast(m.name+' is sold out');return}\n const l=cart.lines.find(x=>x.id===m.id);if(l)l.qty++;else cart.lines.push({id:m.id,name:m.name,price:num(m.price),qty:1});renderPOS();save()};\n$('lines').onclick=e=>{const b=e.target.closest('button[data-d]');if(!b)return;const l=cart.lines[b.dataset.i];l.qty+=+b.dataset.d;if(l.qty<=0)cart.lines.splice(b.dataset.i,1);renderPOS();save()};\nfor(const[id,k]of[['otype','type'],['disc','disc'],['pay','pay']])$(id).onclick=e=>{const b=e.target.closest('button');if(b){cart[k]=b.dataset.v;renderCart();save();if(k==='disc'&&b.dataset.v==='custom')$('discAmt').focus()}};\n$('quick').onclick=e=>{const b=e.target.closest('button');if(b){$('tend').value=b.dataset.t;renderCart();save()}};\n['fee','discAmt','tend'].forEach(i=>$(i).addEventListener('input',()=>{renderCart();save()}));\n['table','cust','phone','onote'].forEach(i=>$(i).addEventListener('input',save));\n$('cartBar').onclick=()=>document.body.classList.add('cartOpen');\n$('closeCart').onclick=$('scrim').onclick=()=>document.body.classList.remove('cartOpen');\nfunction clearCart(){cart={lines:[],type:cart.type,disc:'none',pay:'Cash'};['table','cust','phone','discAmt','onote','tend'].forEach(i=>$(i).value='');$('fee').value=0;renderPOS();save()}\nlet clearArm=0;$('clearCart').onclick=()=>{if(!cart.lines.length)return;if(Date.now()-clearArm>3000){clearArm=Date.now();$('clearCart').textContent='Tap again to clear';setTimeout(()=>$('clearCart').textContent='Clear order',3000);return}clearCart()};\n$('place').onclick=async()=>{if(!cart.lines.length||placing)return;const c=calc();\n if(cart.pay==='Cash'&&c.tend&&c.change<0){toast('Cash received is less than the total');return}\n orderId=orderId||'o'+Date.now().toString(36)+Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>(b%36).toString(36)).join('');\n const sent={id:orderId,items:cart.lines.map(l=>({id:l.id,qty:l.qty})),type:cart.type,table:$('table').value,customer:$('cust').value,phone:$('phone').value,note:$('onote').value,\n  disc:cart.disc,discAmt:num($('discAmt').value),fee:c.fee,total:c.total,method:cart.pay==='Later'?'':cart.pay,tendered:c.tend,by:$('who').value||''};\n placing=true;$('cart').inert=true;$('tiles').inert=true;renderCart();\n try{const o=await call('placeOrder',sent,60000);placing=false;merge([o]);clearCart();document.body.classList.remove('cartOpen');openOrder(o,true);toast('Order saved')}\n catch(e){placing=false;toast(e.net?'No reply from the Sheet. Tap Place order again, it will not be doubled.':e.message);if(e.code==='PRICE')sync(true)}\n $('cart').inert=false;$('tiles').inert=false;renderView()};\n\n/* ---------- order modal ---------- */\nlet openId=null;\nfunction receipt(o){const L=[cfg.name.toUpperCase(),cfg.addr,'',`Order #${pad(o.no)} · ${o.type}${o.table?' · '+o.table:''}`,`${nice(o.date,{day:'numeric',month:'short',year:'numeric'})} ${tm(o.ts)}${o.by?' · '+o.by:''}`,o.customer?'For: '+o.customer:'','-'.repeat(30),\n ...o.items.map(i=>`${i.qty} x ${i.name}`.padEnd(22)+money(i.qty*i.price).padStart(8)),'-'.repeat(30),'Subtotal'.padEnd(22)+money(o.subtotal).padStart(8),\n o.discount?((o.discType==='senior'?'Senior/PWD':'Discount').padEnd(22)+('-'+money(o.discount)).padStart(8)):'',o.fee?'Delivery'.padEnd(22)+money(o.fee).padStart(8):'','TOTAL'.padEnd(22)+money(o.total).padStart(8),\n o.paid?`Paid by ${o.method}`+(o.method==='Cash'&&o.tendered?` ${money(o.tendered)}, change ${money(o.change)}`:''):'NOT YET PAID','',cfg.foot];return L.filter((x,i)=>x!==''||i===2||i===L.length-2).join('\\n')}\nfunction openOrder(o,fresh){openId=o.id;const m=$('mOrder');m.hidden=false;drawOrder(o,fresh)}\nfunction drawOrder(o,fresh){const nexts={New:'Start preparing',Preparing:'Mark ready',Ready:'Served / picked up'};\n $('moBody').innerHTML=`${fresh?`<div class=\"done\"><div class=\"hand\" style=\"font-size:26px;color:var(--ttext)\">order placed!</div><div class=\"f\">#${pad(o.no)}</div>${o.paid&&o.method==='Cash'&&o.change?`<div class=\"change\" style=\"margin:10px 0\"><span>Give change</span><span>${esc(money(o.change))}</span></div>`:''}</div>`:`<h3>Order #${pad(o.no)}</h3><p class=\"note\">${esc(nice(o.date,{weekday:'short',day:'numeric',month:'short'}))}, ${esc(tm(o.ts))} · <span class=\"st ${esc(o.status)}\">${esc(o.status)}</span>${o.paid?'':' · <span class=\"tag unpaid\">Unpaid</span>'}</p>`}\n <pre class=\"rcpt\">${esc(receipt(o))}</pre>${o.note?`<p><b>Kitchen note:</b> ${esc(o.note)}</p>`:''}\n <div class=\"row\">${fresh?`<button class=\"pri\" data-a=\"new\" type=\"button\">Next order</button>`:''}${nexts[o.status]?`<button class=\"teal\" data-a=\"next\" type=\"button\">${nexts[o.status]}</button>`:''}${!o.paid&&o.status!=='Cancelled'?`<button class=\"sunb\" data-a=\"pay\" type=\"button\">Take payment</button>`:''}<button class=\"sec\" data-a=\"copy\" type=\"button\">Copy receipt</button></div>\n <div id=\"payPick\" class=\"seg\" hidden style=\"margin-top:10px\">${['Cash','GCash','Maya','Card'].map(p=>`<button type=\"button\" data-p=\"${p}\">${p}</button>`).join('')}</div>\n ${fresh?'':`<div class=\"row\" style=\"margin-top:10px\">${o.status!=='Cancelled'?`<button class=\"ghost\" data-a=\"cancel\" type=\"button\">Cancel order</button>`:`<button class=\"ghost\" data-a=\"reopen\" type=\"button\">Restore order</button>`}<button class=\"sec\" data-close type=\"button\">Close</button></div>`}`}\nconst saving=new Set();\nasync function upd(id,patch,msg){const o=orders.find(x=>x.id===id);if(!o)return;if(saving.has(id)){toast('Still saving, one moment');return}\n const before={...o};saving.add(id);Object.assign(o,patch);refresh();\n try{const n=await call('updateOrder',{id,...(patch.paid?{method:patch.method}:{status:patch.status})});saving.delete(id);merge([n]);if(msg)toast(msg)}\n catch(e){saving.delete(id);Object.assign(o,before);toast(e.net?'Could not reach the Sheet, try again':e.message)}\n refresh()}\nconst nextSt={New:'Preparing',Preparing:'Ready',Ready:'Done'};\n$('mOrder').onclick=async e=>{const m=$('mOrder');if(e.target===m||e.target.closest('[data-close]')){m.hidden=true;openId=null;return}\n const o=orders.find(x=>x.id===openId);const b=e.target.closest('button');if(!b)return;\n if(b.dataset.a==='new'){m.hidden=true;openId=null;go('order');return}\n if(!o)return;\n if(b.dataset.a==='copy'){copy(receipt(o),'Receipt copied')}\n if(b.dataset.a==='next')upd(o.id,{status:nextSt[o.status]},'#'+pad(o.no)+' → '+nextSt[o.status]);\n if(b.dataset.a==='pay')$('payPick').hidden=false;\n if(b.dataset.p)upd(o.id,{paid:true,method:b.dataset.p,tendered:b.dataset.p==='Cash'?o.total:0,change:0},'Paid by '+b.dataset.p);\n if(b.dataset.a==='cancel')upd(o.id,{status:'Cancelled'},'Order cancelled');\n if(b.dataset.a==='reopen')upd(o.id,{status:'Done'},'Order restored');};\n\n/* ---------- live board ---------- */\nfunction ticket(o){const age=Math.floor((Date.now()-o.ts)/60000);const nx={New:['Start','teal'],Preparing:['Ready','pri'],Ready:['Served','sunb']}[o.status];\n return `<div class=\"tk ${esc(o.status)}\"><div class=\"top\"><span class=\"no\">#${pad(o.no)}</span><span class=\"age${age>=20&&o.status!=='Ready'?' late':''}\" data-ts=\"${o.ts}\">${age<1?'just now':age+' min'}</span></div>\n <div><span class=\"tag\">${esc(o.type)}${o.table?' · '+esc(o.table):''}</span> ${o.customer?`<span class=\"tag\">${esc(o.customer)}</span>`:''} ${o.paid?'':'<span class=\"tag unpaid\">Unpaid</span>'}</div>\n <ul>${o.items.map(i=>`<li><b>${esc(i.qty)}×</b> ${esc(i.name)}</li>`).join('')}</ul>${o.note?`<p class=\"note\" style=\"margin:-4px 0 10px\"><b>Note:</b> ${esc(o.note)}</p>`:''}\n <div class=\"acts\"><button class=\"${nx[1]}\" data-go=\"${esc(o.id)}\" type=\"button\">${nx[0]}</button><button class=\"sec\" data-open=\"${esc(o.id)}\" type=\"button\">Details</button></div></div>`}\nfunction renderLive(){const op=orders.filter(o=>OPEN.includes(o.status)).sort((a,b)=>a.ts-b.ts);\n for(const[s,el,c]of[['New','kNew','cNew'],['Preparing','kPrep','cPrep'],['Ready','kReady','cReady']]){const L=op.filter(o=>o.status===s);$(c).textContent=L.length;$(el).innerHTML=L.map(ticket).join('')||'<p class=\"note\">Nothing here.</p>'}\n $('liveNote').textContent=op.length?'Oldest first. Tickets past 20 minutes turn red.':'All caught up.'}\nfunction renderBadge(){const n=orders.filter(o=>o.status==='New').length;$('liveN').hidden=!n;$('liveN').textContent=n}\n$('v-live').onclick=e=>{const b=e.target.closest('button');if(!b)return;const o=orders.find(x=>x.id===(b.dataset.go||b.dataset.open));if(!o)return;\n if(b.dataset.open)openOrder(o);else upd(o.id,{status:nextSt[o.status]},'#'+pad(o.no)+' → '+nextSt[o.status])};\nconst ageTimer=setInterval(()=>{if(view!=='live')return;document.querySelectorAll('.age[data-ts]').forEach(e=>{const a=Math.floor((Date.now()-e.dataset.ts)/60000);e.textContent=a<1?'just now':a+' min'})},30000);\n\n/* ---------- sales ---------- */\nfunction bars(el,list,fmt){const m=Math.max(1,...list.map(x=>x.v));el.innerHTML=list.length?list.map(x=>`<div class=\"${x.cls||''}\"><span>${esc(x.k)}</span><i style=\"width:${(x.v/m*100).toFixed(1)}%\"></i><b>${esc(fmt(x))}</b></div>`).join(''):'<p class=\"note\">No sales yet.</p>'}\nconst sumOf=L=>L.reduce((s,o)=>s+o.total,0);\nconst costOf=o=>o.items.reduce((s,i)=>{const m=menu.find(x=>x.id===i.id);return s+num(i.cost||m?.cost)*num(i.qty)},0);\nfunction renderSales(){const t=today(),d=$('sDay').value||t,y=addDays(d,-1);\n const D=orders.filter(o=>o.date===d&&live(o)),Y=orders.filter(o=>o.date===y&&live(o));const s=sumOf(D),ys=sumOf(Y),ch=ys?(s-ys)/ys*100:null;\n $('salesTitle').textContent=d===t?\"Today's sales\":'Sales for '+nice(d);const oldest=addDays(t,1-KEEP);$('salesDate').textContent=d<oldest?'Older days are in the Google Sheet, Summary tab':nice(d,{weekday:'long',day:'numeric',month:'long'});\n const unpaid=D.filter(o=>!o.paid);const hasCost=D.length>0&&D.every(o=>o.items.every(i=>num(i.cost)||num(menu.find(x=>x.id===i.id)?.cost)));\n const prof=D.reduce((a,o)=>a+o.total-o.fee-costOf(o),0);\n const K=[['hero','Sales',money(s),ch==null?(ys?'':'No sales the day before'):`<span class=\"${ch>=0?'up':'down'}\">${ch>=0?'▲':'▼'} ${Math.abs(ch).toFixed(0)}%</span> vs ${esc(money(ys))} the day before`],\n  ['','Orders',D.length,D.length?'Average '+esc(money(s/D.length)):'—'],\n  ['','Collected',money(sumOf(D.filter(o=>o.paid))),unpaid.length?`<span class=\"down\">${unpaid.length} unpaid · ${esc(money(sumOf(unpaid)))}</span>`:'Everything paid'],\n  ['','Dishes sold',D.reduce((a,o)=>a+o.items.reduce((b,i)=>b+num(i.qty),0),0),hasCost?'Profit about '+esc(money(prof)):'Add every dish\\'s cost in Menu to see profit'],\n  ['','Discounts',money(D.reduce((a,o)=>a+o.discount,0)),D.filter(o=>o.discType==='senior').length+' senior/PWD']];\n $('kpis').innerHTML=K.map(([c,a,b,n])=>`<div class=\"stat ${c}\"><small>${esc(a)}</small><div class=\"v\">${esc(b)}</div><small>${n}</small></div>`).join('');\n const H=Array(24).fill(0);D.forEach(o=>H[hourOf(o.ts)]+=o.total);\n let a=H.findIndex(v=>v),b=23-[...H].reverse().findIndex(v=>v);if(a<0){a=11;b=21}a=Math.min(a,11);b=Math.max(b,20);const mx=Math.max(1,...H),pk=H.indexOf(Math.max(...H));\n const hl=h=>(h%12||12)+(h<12?'a':'p');\n $('hours').innerHTML=H.slice(a,b+1).map((v,i)=>`<div class=\"${a+i===pk&&v?'pk':''}\" title=\"${hl(a+i)}: ${esc(money(v))}\"><i style=\"height:${(v/mx*100).toFixed(1)}%\"></i></div>`).join('');\n $('hoursL').innerHTML=H.slice(a,b+1).map((v,i)=>`<span>${(a+i)%2?'':hl(a+i)}</span>`).join('');\n const P={};D.forEach(o=>o.items.forEach(i=>{const k=i.name;P[k]=P[k]||{q:0,v:0};P[k].q+=num(i.qty);P[k].v+=num(i.qty)*num(i.price)}));\n bars($('top'),Object.entries(P).sort((x,z)=>z[1].q-x[1].q).slice(0,8).map(([k,v])=>({k,v:v.q,amt:v.v})),x=>x.v+' · '+money(x.amt));\n bars($('days'),Array.from({length:14},(_,i)=>{const dd=addDays(t,-i);return{k:nice(dd,{weekday:'short',day:'numeric'}),v:sumOf(orders.filter(o=>o.date===dd&&live(o))),cls:dd===d?'today':''}}),x=>money(x.v));\n const py={};D.forEach(o=>{const k=o.paid?o.method:'Unpaid';py[k]=(py[k]||0)+o.total});bars($('pays'),Object.entries(py).sort((x,z)=>z[1]-x[1]).map(([k,v])=>({k,v})),x=>money(x.v));\n const ty={};D.forEach(o=>ty[o.type]=(ty[o.type]||0)+1);bars($('types'),Object.entries(ty).map(([k,v])=>({k,v})),x=>x.v+' orders');\n const M=orders.filter(o=>o.date.slice(0,7)===d.slice(0,7)&&live(o)),days=new Set(M.map(o=>o.date)).size;\n const best=[...new Set(M.map(o=>o.date))].map(x=>[x,sumOf(M.filter(o=>o.date===x))]).sort((p,q)=>q[1]-p[1])[0];\n $('month').innerHTML=[['Month sales',money(sumOf(M))],['Orders',M.length],['Daily average',money(days?sumOf(M)/days:0)],['Best day',best?nice(best[0])+' · '+money(best[1]):'—']].map(([k,v])=>`<div class=\"stat\"><small>${esc(k)}</small><div class=\"v\" style=\"font-size:22px\">${esc(v)}</div></div>`).join('');\n if(d.slice(0,7)+'-01'<oldest)$('month').innerHTML='<p class=\"note\">This month is too old to load in full here. See the Summary tab in the Google Sheet.</p>';\n $('rep').textContent=report(d)}\nfunction report(d){const A=orders.filter(o=>o.date===d),D=A.filter(live);const s=sumOf(D);const P={};D.forEach(o=>o.items.forEach(i=>P[i.name]=(P[i.name]||0)+num(i.qty)));const py={};D.filter(o=>o.paid).forEach(o=>py[o.method]=(py[o.method]||0)+o.total);\n return `${cfg.name} — sales report\n${nice(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}\n\nTotal sales: ${money(s)}\nOrders: ${D.length}${A.length-D.length?` (${A.length-D.length} cancelled)`:''}\nAverage order: ${money(D.length?s/D.length:0)}\nCollected: ${money(sumOf(D.filter(o=>o.paid)))}\nUnpaid: ${money(sumOf(D.filter(o=>!o.paid)))}\nDiscounts: ${money(D.reduce((a,o)=>a+o.discount,0))}\n\nDishes sold\n${Object.entries(P).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`• ${k}: ${v}`).join('\\n')||'• none'}\n\nPayments\n${Object.entries(py).map(([k,v])=>`• ${k}: ${money(v)}`).join('\\n')||'• none'}`}\n$('sDay').oninput=renderSales;\n$('copyRep').onclick=()=>copy($('rep').textContent,'Report copied');\n\n/* ---------- history ---------- */\nfunction inRange(o){const r=$('fRange').value,t=today();return r==='all'||(r==='today'?o.date===t:r==='yday'?o.date===addDays(t,-1):r==='month'?o.date.slice(0,7)===t.slice(0,7):r==='day'?o.date===($('fDay').value||t):o.date>addDays(t,-r))}\nfunction filtered(){const s=$('fStatus').value,q=$('fq').value.trim().toLowerCase().replace(/^#/,'');\n return orders.filter(o=>inRange(o)&&(!s||(s==='open'?OPEN.includes(o.status):s==='unpaid'?!o.paid&&live(o):o.status===s))&&(!q||[pad(o.no),o.customer,o.table,o.phone,o.note,o.by,...o.items.map(i=>i.name)].join(' ').toLowerCase().includes(q)))}\nfunction renderHistory(){$('fDayW').hidden=$('fRange').value!=='day';const L=filtered(),V=L.filter(live);\n $('hSum').textContent=`${L.length} orders · ${money(sumOf(V))} sales · ${money(sumOf(V.filter(o=>!o.paid)))} unpaid`;\n $('olist').innerHTML=L.length?L.map(o=>`<button class=\"orow\" type=\"button\" data-id=\"${esc(o.id)}\"><span class=\"no\">#${pad(o.no)}</span><span><b>${esc(o.customer||o.table||o.type)}</b> <span class=\"st ${esc(o.status)}\">${esc(o.status)}</span>${o.paid?'':' <span class=\"tag unpaid\">Unpaid</span>'}<span class=\"it\" style=\"display:block\">${esc(o.items.map(i=>i.qty+'× '+i.name).join(', '))}</span></span><span class=\"r\"><b>${esc(money(o.total))}</b><span class=\"note\">${esc(o.date===today()?tm(o.ts):nice(o.date))}</span></span></button>`).join(''):'<div class=\"empty\">No orders here.</div>'}\n['fRange','fStatus','fq','fDay'].forEach(i=>$(i).addEventListener('input',renderHistory));\n$('olist').onclick=e=>{const b=e.target.closest('.orow');const o=b&&orders.find(x=>x.id===b.dataset.id);if(o)openOrder(o)};\n\n/* ---------- menu admin ---------- */\nlet editItem=null;\nfunction renderMenu(){const cats=[...new Set(menu.map(m=>m.cat||'Other'))];\n $('mlist').innerHTML=menu.length?cats.map(c=>`<h3 class=\"cat\">${esc(c)}</h3>`+menu.filter(m=>(m.cat||'Other')===c).map(m=>`<div class=\"mrow\"><div><div class=\"p\">${esc(m.name)}</div><div class=\"note\">${esc(money(m.price))}${num(m.cost)?' · cost '+esc(money(m.cost)):''}${m.desc?' · '+esc(m.desc):''}</div></div><label class=\"switch\"><input type=\"checkbox\" data-on=\"${esc(m.id)}\"${m.on!==false?' checked':''}> ${m.on!==false?'Available':'Sold out'}</label><button class=\"sec sm\" data-ed=\"${esc(m.id)}\" type=\"button\">Edit</button></div>`).join('')).join(''):'<div class=\"empty\">No dishes yet. Tap <b>+ Add dish</b>.</div>';\n $('catList').innerHTML=cats.map(c=>`<option value=\"${esc(c)}\">`).join('');}\nfunction itemModal(m){editItem=m||null;$('miTitle').textContent=m?'Edit dish':'Add dish';$('miName').value=m?.name||'';$('miCat').value=m?.cat||'';$('miPrice').value=m?.price??'';$('miCost').value=m?.cost||'';$('miDesc').value=m?.desc||'';$('miOn').checked=m?m.on!==false:true;$('miDel').hidden=!m;$('miDel').textContent='Delete';$('mItem').hidden=false;$('miName').focus()}\n$('addItem').onclick=()=>itemModal();\n$('mlist').onclick=e=>{const b=e.target.closest('[data-ed]');if(b)itemModal(menu.find(m=>m.id===b.dataset.ed))};\n$('mlist').onchange=e=>{const id=e.target.dataset.on;const on=e.target.checked;if(id)call('saveDish',{id,on,onlyAvailability:true}).then(r=>{setMenu(r.menu);toast(on?'Back on the menu':'Marked sold out')}).catch(x=>{toast(x.net?'Could not reach the Sheet, try again':x.message);renderView()})};\n$('mItem').onclick=async e=>{if(e.target===$('mItem')||e.target.closest('[data-close]')){$('mItem').hidden=true;return}\n if(e.target.id==='miSave'){const name=$('miName').value.trim();if(!name){toast('Give the dish a name');return}\n  await busy(e.target,'Saving…',async()=>{const r=await call('saveDish',{id:editItem?.id||'',name,cat:$('miCat').value,price:num($('miPrice').value),cost:num($('miCost').value),desc:$('miDesc').value,on:$('miOn').checked});setMenu(r.menu);$('mItem').hidden=true;toast('Saved '+name)})}\n if(e.target.id==='miDel'&&editItem){if(e.target.textContent==='Delete'){e.target.textContent='Tap again to delete';return}\n  await busy(e.target,'Deleting…',async()=>{const r=await call('deleteDish',{id:editItem.id});setMenu(r.menu);$('mItem').hidden=true;toast('Deleted')})}};\nasync function busy(b,label,fn){const t=b.textContent;b.disabled=true;b.textContent=label;try{await fn()}catch(e){toast(e.net?'Could not reach the Sheet, try again':e.message)}b.disabled=false;b.textContent=t}\n$('cfSave').onclick=e=>busy(e.target,'Saving…',async()=>{const c={name:$('cfName').value.trim()||'Mondays Cafe',cur:$('cfCur').value.trim()||'₱',addr:$('cfAddr').value.trim(),foot:$('cfFoot').value.trim(),staff:$('cfStaff').value.trim()};await call('saveSettings',c);cfg=c;applyCfg();renderView();toast('Settings saved')});\naddEventListener('keydown',e=>{if(e.key==='Escape'){$('mItem').hidden=true;$('mOrder').hidden=true;openId=null;document.body.classList.remove('cartOpen')}});\n\n/* ---------- staff picker ---------- */\nfunction applyCfg(){for(const[k,id]of[['name','cfName'],['cur','cfCur'],['addr','cfAddr'],['foot','cfFoot'],['staff','cfStaff']])if(document.activeElement!==$(id))$(id).value=cfg[k]||'';\n $('cafeName').textContent=cfg.name;const names=String(cfg.staff||'').split(',').map(s=>s.trim()).filter(Boolean);const cur=$('who').value||store.get('mc-who')||'';\n $('who').innerHTML='<option value=\"\">Staff</option>'+names.map(n=>`<option${n===cur?' selected':''}>${esc(n)}</option>`).join('');$('who').hidden=!names.length}\n$('who').onchange=()=>store.set('mc-who',$('who').value);\n\n/* ---------- talking to the Google Sheet ---------- */\nlet token=store.get('mc-token')||'',rev='',since=0,lastFull=0,timer=0,syncing=false,again=false,misses=0;\nconst call=(name,args={},ms=30000)=>new Promise((res,rej)=>{const tk=token,t=setTimeout(()=>rej({net:true}),ms);\n google.script.run.withSuccessHandler(s=>{clearTimeout(t);let r;try{r=JSON.parse(s)}catch{rej({net:true});return}\n   if(r.ok){res(r.data);return}\n   if(r.code==='AUTH'&&tk===token)signOut(r.error);\n   rej({message:r.error,code:r.code})})\n  .withFailureHandler(()=>{clearTimeout(t);rej({net:true})}).api(name,tk,JSON.stringify(args))});\nfunction refresh(){if(openId&&!$('mOrder').hidden){const o=orders.find(x=>x.id===openId);if(o)drawOrder(o,!!$('moBody').querySelector('.done'))}renderView()}\nfunction merge(list){const m=new Map(orders.map(o=>[o.id,o]));list.forEach(o=>{const h=m.get(o.id);if(!saving.has(o.id)&&(!h||o.updated>=h.updated))m.set(o.id,o)});orders=[...m.values()].sort((a,b)=>b.ts-a.ts)}\nfunction setMenu(list){menu=list;ready=true;\n cart.lines=cart.lines.filter(l=>menu.some(m=>m.id===l.id));\n cart.lines.forEach(l=>{const m=menu.find(x=>x.id===l.id);l.name=m.name;l.price=m.price});renderView()}\nasync function sync(full){if(!token)return;if(syncing){again=again||!!full;return}\n clearTimeout(timer);syncing=true;const tk=token,all=full===true||!since||Date.now()-lastFull>600000;\n try{const r=await call('state',all?{}:{rev,since});if(tk===token){misses=0;\n   if(!r.same){rev=r.rev;since=r.since;const c={...r.cfg,cur:r.cfg.cur||'₱',name:r.cfg.name||'Mondays Cafe'},newCfg=JSON.stringify(c)!==JSON.stringify(cfg);cfg=c;\n    if(r.full){lastFull=Date.now();orders=orders.filter(o=>saving.has(o.id))}\n    merge(r.orders);if(newCfg)applyCfg();setMenu(r.menu);refresh()}\n   $('sync').textContent='Live';$('sync').classList.add('ok');banner('')}}\n catch(e){if(tk===token){misses++;$('sync').textContent='Reconnecting…';$('sync').classList.remove('ok');if(misses>2)banner(e.net?'Cannot reach the Google Sheet. Check the internet connection.':e.message)}}\n syncing=false;if(again){again=false;sync(true);return}\n if(token&&!document.hidden)timer=setTimeout(sync,misses?Math.min(60000,5000*2**misses):view==='live'?5000:10000)}\ndocument.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});\naddEventListener('online',()=>sync());\n\n/* ---------- sign in ---------- */\nfunction showLogin(msg){$('login').hidden=false;$('pinMsg').textContent=msg||'';$('pin').value='';$('pin').focus()}\nfunction signOut(msg){token='';store.set('mc-token','');clearTimeout(timer);orders=[];menu=[];rev='';since=0;ready=false;$('mOrder').hidden=true;$('mItem').hidden=true;openId=null;renderView();showLogin(msg)}\n$('signOut').onclick=()=>signOut('');\n$('loginForm').onsubmit=async e=>{e.preventDefault();const b=$('pinGo');b.disabled=true;b.textContent='Opening…';$('pinMsg').textContent='';\n try{const r=await call('login',{pin:$('pin').value});token=r.token;store.set('mc-token',token);$('login').hidden=true;$('pin').value='';sync(true)}\n catch(x){$('pinMsg').textContent=x.net?'No reply. Check the internet and try again.':x.message;$('pin').select()}\n b.disabled=false;b.textContent='Open'};\n\ntry{const d=JSON.parse(store.get('mc-cart')||'null');if(d?.cart?.lines){cart=d.cart;for(const k of FIELDS)if(d.f?.[k]!=null)$(k).value=d.f[k]}}catch{}\napplyCfg();go('order');if(token)sync(true);else showLogin();\n}\n</script>\n</body>\n</html>\n";
