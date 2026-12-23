/**
 * Mondays Cafe order desk, server side. Lives inside a Google Sheet.
 * Run setup() once, then Deploy > New deployment > Web app.
 *
 * @OnlyCurrentDoc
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
  return HtmlService.createHtmlOutputFromFile('Index')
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
