const $ = id => document.getElementById(id);
// A payee is either a UPI ID (name@bank) or a bank account + IFSC, which UPI accepts as 1234567890@IFSC0001234.ifsc.npci.upi
const VPA_RE = /^[\w.\-]{2,}@[A-Za-z][A-Za-z0-9]+$/;
const BANK_RE = /^(\d{9,18})@([A-Z]{4}0[A-Z0-9]{6})\.ifsc\.npci\.upi$/;
const validPayee = v => typeof v === 'string' && (VPA_RE.test(v) || BANK_RE.test(v));
// Cards show only the last 4 digits of a bank account number
const shown = a => { const m = BANK_RE.exec(a.vpa); return m ? 'A/c ••••' + m[1].slice(-4) + ' · ' + m[2] : a.vpa; };
const KEY = 'shopqr.v2';
let data = { accounts: [], last: 0 };
try { data = Object.assign(data, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; } };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };

// Screens: accounts > pay > qrView. Each step adds a history entry, so the phone's
// back button returns one screen at a time.
let current = 'accounts', unlocked = false, wakeLock;
function show(view) {
  if (view === 'admin' && !unlocked) view = 'accounts';
  if (view !== 'admin') unlocked = false;
  if (view === 'qrView' && !$('qr').firstChild) view = 'accounts';
  if (view === 'pay' && !data.accounts.length) view = 'accounts';
  if (current === 'qrView' && view !== 'qrView') wakeLock?.release().catch(() => {});
  current = view;
  ['accounts', 'pay', 'qrView', 'login', 'admin'].forEach(id => $(id).hidden = id !== view);
  document.body.dataset.view = view;
  $('adminBtn').hidden = view !== 'accounts';
  if (view === 'pay') drawChosen();
  scrollTo(0, 0);
}
function go(view) { history.pushState({ view }, ''); show(view); }
addEventListener('popstate', e => show(e.state?.view || 'accounts'));

function drawChosen() {
  const a = data.accounts[data.last];
  const text = el('span', a.label, 'grow'); text.append(el('small', shown(a)));
  $('chosen').replaceChildren(iconFor(a.icon), text);
  tint($('chosen'), a.icon);
}

// Change the order of the account cards
function move(i, step) {
  const j = i + step, list = data.accounts;
  [list[i], list[j]] = [list[j], list[i]];
  if (data.last === i) data.last = j; else if (data.last === j) data.last = i;
  resetForm(); save(); drawAccounts();
}

// Account icons (24x24 line drawings)
const svg = body => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
// man: short hair, broad shoulders, collar
const man = extra => svg('<circle cx="12" cy="8" r="4.5"/><path d="M7.6 7c3 .3 5.5-.6 6.8-2.3.5 1 1.2 1.7 2 2.100M4 22c0-5 3.5-7.5 8-7.500s8 2.5 8 7.5"/>' + extra);
// woman: long hair, dress neckline
const woman = svg('<circle cx="12" cy="8.5" r="4"/><path d="M5.5 14c1.5-1.5 1-4 1.5-7C7.5 4 9.5 2.5 12 2.500S16.5 4 17 7c.5 3 0 5.5 1.5 7-1.5 1-3.5.8-4.5 0M5.5 14c1.5 1 3.5.8 4.5 0M8.5 8c3 0 5-1 6-2.500M4.5 22c.5-4.5 3.5-6.5 7.5-6.500s7 2 7.5 6.500M9.5 16l2.5 3 2.5-3"/>');
// two people shaking hands
const handshake = svg('<circle cx="5" cy="5" r="2.5"/><circle cx="19" cy="5" r="2.5"/><path d="M2 21v-8c0-2 1.3-3.5 3-3.500s2.5 1 3.5 2.500l2 2.500M22 21v-8c0-2-1.3-3.5-3-3.500s-2.5 1-3.5 2.500l-2 2.500M10.5 14.500c.8-.8 2.2-.8 3 0s.8 2.2 0 3-2.2.8-3 0-.8-2.2 0-3M6 15l4.5 2.500M18 15l-4.5 2.5"/>');
const ICONS = {
  naman: ['Naman', man('<path d="M9.5 15l2.5 3 2.5-3M12 18v4"/>'), '#ffe0d6', '#a8360f'],
  madhur: ['Madhur', man('<circle cx="10" cy="9" r="1.4"/><circle cx="14" cy="9" r="1.4"/><path d="M11.4 9h1.2M9 15l3 2.5 3-2.5"/>'), '#ebe2fb', '#5b33a6'],
  ritu: ['Ritu', woman, '#fbdde9', '#9c1f55'],
  arun: ['Arun Enterprises', man('<path d="M13 18h8v4h-8zM15.5 18v-1.500h3V18"/>'), '#fff0c2', '#7a5600'],
  naveen: ['Naveen', man('<path fill="currentColor" d="M12 10c-.8-.7-2.2-.4-3 .6 1 .6 2.4.4 3-.4.6.8 2 1 3 .4-.8-1-2.2-1.3-3-.6z"/><path d="M8 16v6M16 16v6"/>'), '#d6f3f5', '#096671'],
  dfc: ['DFC', handshake, '#e3e8ef', '#2c4061'],
  shop: ['Shop', svg('<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M10 20v-5h4v5"/>'), '#f4e4da', '#8a4b2d'],
  bank: ['Bank', svg('<path d="M3 9l9-5 9 5zM5 12v6M10 12v6M14 12v6M19 12v6M3 21h18"/>'), '#d8ecfa', '#0b5a87']
};
function iconFor(key) {
  const [, art, bg, fg] = ICONS[key] || ICONS.bank;
  const s = el('span', null, 'badge');
  s.style.background = bg; s.style.color = fg;
  s.innerHTML = art;
  return s;
}

// Each account carries its icon colour through the screens
const tint = (node, key) => node.style.setProperty('--c', (ICONS[key] || ICONS.bank)[3]);

function drawAccounts() {
  if (data.last >= data.accounts.length) data.last = 0;
  $('empty').hidden = data.accounts.length > 0;
  $('accts').dataset.count = Math.min(data.accounts.length, 4);
  $('accts').replaceChildren(...data.accounts.map((a, i) => {
    const b = el('button', null, 'acct'); b.type = 'button';
    const text = el('span', a.label); text.append(el('small', shown(a)));
    b.append(iconFor(a.icon), text);
    tint(b, a.icon);
    b.onclick = () => {
      data.last = i; save();
      $('amt').value = ''; $('payErr').textContent = '';
      go('pay');
    };
    return b;
  }));
  $('list').replaceChildren(...data.accounts.map((a, i) => {
    const row = el('div', null, 'row');
    const x = el('button', 'Remove', 'danger'); x.type = 'button';
    x.onclick = () => {
      if (x.textContent === 'Remove') { x.textContent = 'Tap again'; return; }
      data.accounts.splice(i, 1);
      resetForm();
      if (i < data.last) data.last--;
      save(); drawAccounts();
    };
    const text = el('span', a.label, 'grow'); text.append(el('small', shown(a)));
    const edit = el('button', 'Edit'); edit.type = 'button';
    edit.onclick = () => startEdit(i);
    const arrow = (symbol, step, name) => {
      const b = el('button', symbol); b.type = 'button';
      b.setAttribute('aria-label', 'Move ' + a.label + ' ' + name);
      b.disabled = !data.accounts[i + step];
      b.onclick = () => move(i, step);
      return b;
    };
    const buttons = el('div', null, 'actions');
    buttons.append(arrow('↑', -1, 'up'), arrow('↓', 1, 'down'), edit, x);
    row.append(iconFor(a.icon), text, buttons);
    return row;
  }));
  if (!data.accounts.length) $('list').replaceChildren(el('p', 'None yet. Add one below.', 'note'));
}

// Amount entry: digits with at most two decimals
function clean(v) {
  const [whole, ...dec] = v.replace(/[^\d.]/g, '').split('.');
  return whole.slice(0, 7) + (dec.length ? '.' + dec.join('').slice(0, 2) : '');
}
$('amt').oninput = () => $('amt').value = clean($('amt').value);
['1','2','3','4','5','6','7','8','9','.','0','⌫'].forEach(k => {
  const b = el('button', k); b.type = 'button';
  if (k === '⌫') b.setAttribute('aria-label', 'Delete last digit');
  b.onclick = () => { const v = $('amt').value; $('amt').value = k === '⌫' ? v.slice(0, -1) : clean(v + k); };
  $('pad').append(b);
});

const upiLink = (a, n) => 'upi://pay?pa=' + encodeURIComponent(a.vpa).replace('%40', '@') +
  '&pn=' + encodeURIComponent(a.payee) + '&am=' + n.toFixed(2) + '&cu=INR';

$('make').onclick = async () => {
  const a = data.accounts[data.last], n = Number($('amt').value);
  $('payErr').textContent = !a ? 'Add an account first (tap Admin).' : !(n > 0) ? 'Enter an amount above ₹0.' : '';
  if (!a || !(n > 0)) return;
  const q = qrcode(0, 'M'); q.addData(upiLink(a, n)); q.make();
  $('qr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 24, scalable: true });
  $('qSum').textContent = '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  $('qName').textContent = 'Pay to ' + a.payee;
  $('qIcon').replaceChildren(iconFor(a.icon));
  tint($('ticket'), a.icon);
  go('qrView');
  try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
};
// Back two screens, to the account cards
$('next').onclick = () => history.go(-2);

// The one admin, fixed in code. Only a salted hash of the password is kept here.
const ADMIN = {
  id: 'admin',
  salt: '6008f8f736b6872e721b7ddfa622b315',
  hash: '6735bcf0c75038c7e3a97bd46d48d8d6f3ddbe2653e04bffdb890b8e0f868d6c'
};
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
async function hash(id, password) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(id + '\n' + password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(ADMIN.salt), iterations: 150000, hash: 'SHA-256' }, key, 256));
}

$('adminBtn').onclick = () => { $('loginForm').reset(); $('loginErr').textContent = ''; go('login'); };

$('loginForm').onsubmit = async e => {
  e.preventDefault();
  const id = $('uid').value.trim(), p = $('pwd').value, fail = m => $('loginErr').textContent = m;
  if (!crypto.subtle) return fail('Open the app from its https:// address to log in.');
  if (id !== ADMIN.id || await hash(id, p) !== ADMIN.hash) return fail('Wrong ID or password.');
  $('loginForm').reset(); resetForm();
  // admin takes the place of the login screen, so back goes straight to the cards
  unlocked = true;
  history.replaceState({ view: 'admin' }, ''); show('admin');
};

let editing = null; // index of the account being edited
function setMode() {
  const bank = document.querySelector('input[name=mode]:checked').value === 'bank';
  $('upiBox').hidden = bank; $('bankBox').hidden = !bank;
}
function resetForm() {
  editing = null;
  $('addForm').reset(); setMode(); $('addErr').textContent = '';
  $('formTitle').textContent = 'Add account';
  $('saveBtn').textContent = 'Save account';
  $('cancelEdit').hidden = true;
}
function startEdit(i) {
  resetForm();
  editing = i;
  const a = data.accounts[i];
  $('label').value = a.label; $('payee').value = a.payee;
  const m = BANK_RE.exec(a.vpa);
  document.querySelector('input[name=mode][value="' + (m ? 'bank' : 'upi') + '"]').checked = true;
  if (m) { $('acctNo').value = m[1]; $('ifsc').value = m[2]; } else $('vpa').value = a.vpa;
  setMode();
  document.querySelector('input[name=icon][value="' + (ICONS[a.icon] ? a.icon : 'bank') + '"]').checked = true;
  $('formTitle').textContent = 'Edit account';
  $('saveBtn').textContent = 'Save changes';
  $('cancelEdit').hidden = false;
  $('addForm').scrollIntoView();
}
$('cancelEdit').onclick = resetForm;
document.querySelectorAll('input[name=mode]').forEach(r => r.onchange = setMode);

$('addForm').onsubmit = e => {
  e.preventDefault();
  const label = $('label').value.trim(), payee = $('payee').value.trim();
  const bank = document.querySelector('input[name=mode]:checked').value === 'bank';
  if (!label || !payee) return $('addErr').textContent = 'Fill in the label and the name.';
  let vpa;
  if (bank) {
    const no = $('acctNo').value.replace(/\s/g, ''), ifsc = $('ifsc').value.trim().toUpperCase();
    if (!/^\d{9,18}$/.test(no)) return $('addErr').textContent = 'Account number should be 9 to 18 digits.';
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) return $('addErr').textContent = 'IFSC has 11 characters, like HDFC0001234.';
    vpa = no + '@' + ifsc + '.ifsc.npci.upi';
  } else {
    vpa = $('vpa').value.trim();
    if (!VPA_RE.test(vpa)) return $('addErr').textContent = 'That is not a UPI ID. It looks like name@bank.';
  }
  const icon = document.querySelector('input[name=icon]:checked').value;
  if (editing === null) data.accounts.push({ label, payee, vpa, icon });
  else data.accounts[editing] = { label, payee, vpa, icon };
  drawAccounts(); resetForm();
  $('addErr').textContent = save() ? '' : 'Storage is blocked, so this account will be lost on closing.';
};

// Ask the browser not to clear saved accounts when storage runs low
navigator.storage?.persist?.().catch(() => {});

// Backup file: a copy of the accounts that survives cleared browser data
$('export').onclick = () => {
  if (!data.accounts.length) return $('backupMsg').textContent = 'Add an account first.';
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data.accounts, null, 2)], { type: 'application/json' }));
  link.download = 'shop-qr-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  $('backupMsg').textContent = 'Backup saved to your Downloads.';
};
$('import').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const list = JSON.parse(await file.text());
    const ok = Array.isArray(list) && list.length && list.every(x => x && typeof x.label === 'string' && typeof x.payee === 'string' && validPayee(x.vpa));
    if (!ok) throw new Error('bad file');
    data.accounts = list.map(({ label, payee, vpa, icon }) => ({ label, payee, vpa, icon }));
    data.last = 0; resetForm(); drawAccounts();
    $('backupMsg').textContent = save() ? 'Restored ' + list.length + ' accounts.' : 'Restored, but this browser is blocking storage.';
  } catch (err) { $('backupMsg').textContent = 'That is not a Shop QR backup file.'; }
  e.target.value = '';
};

document.querySelectorAll('.back').forEach(b => b.onclick = () => history.back());
Object.entries(ICONS).forEach(([key, [name]], i) => {
  const choice = el('label', null, 'choice'), input = el('input');
  input.type = 'radio'; input.name = 'icon'; input.value = key; input.defaultChecked = i === 0;
  choice.append(input, iconFor(key), el('span', name));
  $('icons').append(choice);
});
drawAccounts();
try { localStorage.setItem('shopqr.test', '1'); localStorage.removeItem('shopqr.test'); }
catch (e) { $('storageWarn').hidden = false; }
if (location.protocol !== 'https:' && location.hostname !== 'localhost') $('storageWarn').hidden = false;
history.replaceState({ view: 'accounts' }, '');
show('accounts');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
