{
const WEEK = 7 * 24 * 3600 * 1000;
const KEY = 'lotcheck.cars.v1', SKEY = 'lotcheck.settings.v1';
const CONCURRENCY = 3;
// Two interchangeable Apify scrapers. Both return Facebook's own listing fields (marketplace_listing_title, listing_price, …).
const ACTORS = {
  apify: { id: 'apify~facebook-marketplace-scraper', start: 0, item: 0.0062,
    input: (c, per) => ({ startUrls: [{ url: fbUrl(c) }], resultsLimit: per, includeListingDetails: false }) },
  memo23: { id: 'memo23~facebook-marketplace-scraper-ppe', start: 0.005, item: 0.0015,
    input: (c, per) => ({ searchQuery: searchText(c), marketplaceLocation: cityslug(), categories: ['vehicles'], maxItems: per,
      sortBy: 'best_match', minDelay: 1, maxDelay: 2, includeSeller: false }) }
};
const actor = () => ACTORS[settings.scraper] || ACTORS.apify;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => n == null || isNaN(n) ? '—' : '$' + Math.round(n).toLocaleString('en-US');
const kmi = n => n >= 1000 ? Math.round(n / 1000) + 'k mi' : n + ' mi';
const costPer = () => actor().start + (+settings.per || 30) * actor().item;

// ---------- storage (local only, auto-expires after 7 days) ----------
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast('Phone storage is full'); } };
let cars = load(KEY, {});
const auc = () => settings.mode !== 'private';
const settings = Object.assign({ mode: 'auction', token: '', scraper: 'apify', city: '', spread: '0', per: '30', auto: '1', margin: '20', fees: '800', variants: '1' }, load(SKEY, {}));
if (settings.pmargin == null) { settings.pmargin = settings.margin; settings.pfees = settings.fees; save(SKEY, settings); }   // private seller keeps its own margin + costs (starts as a copy, saved once)
const sk = k => !auc() && (k === 'margin' || k === 'fees') ? 'p' + k : k;  // which saved setting a Settings box edits in this mode
const mg = () => settings[sk('margin')], fe = () => settings[sk('fees')];
let current = null;

for (const c of Object.values(cars)) {                         // migrate + reset pulls cut off by closing the app
  if (c.prices) { c.listings = c.prices.map(p => ({ p, m: 1 })); delete c.prices; }
  c.listings ||= [];
  if (c.fetch && (c.fetch.s === 'run' || c.fetch.s === 'queued')) c.fetch = { s: 'err', msg: 'Interrupted. Tap Pull prices' };
}
function purge() {
  const now = Date.now(); let n = 0;
  for (const id in cars) if (now - cars[id].added > WEEK) { delete cars[id]; n++; }
  if (n) save(KEY, cars);
  return n;
}
const saveAll = () => { save(KEY, cars); renderList(); };
const touch = c => { c.updated = Date.now(); saveAll(); };

// ---------- VIN helpers ----------
const TR = {A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9};
const W = [8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
const vinOk = v => /^[A-HJ-NPR-Z0-9]{17}$/.test(v);
function checkDigitOk(v) {
  let s = 0;
  for (let i = 0; i < 17; i++) { const c = v[i]; s += (/\d/.test(c) ? +c : TR[c]) * W[i]; }
  const r = s % 11; return v[8] === (r === 10 ? 'X' : String(r));
}
function cleanScan(raw) {
  let t = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (t.length === 18 && t[0] === 'I') t = t.slice(1);           // import marker on some windshield labels
  if (vinOk(t)) return t;
  const m = t.match(/[A-HJ-NPR-Z0-9]{17}/g);
  return m ? (m.find(checkDigitOk) || m[0]) : null;
}
const YC = 'ABCDEFGHJKLMNPRSTVWXY123456789';
function offlineYear(v) {
  const i = YC.indexOf(v[9]); if (i < 0) return null;
  let y = (/[A-Z]/.test(v[6]) ? 2010 : 1980) + i;
  if (y > new Date().getFullYear() + 1) y -= 30;
  return y;
}
const WMI = [['1GC','Chevrolet'],['1GT','GMC'],['1G1','Chevrolet'],['1G4','Buick'],['1G6','Cadillac'],['1GN','Chevrolet'],['1GK','GMC'],['1G','GM'],['2G','GM'],['3G','GM'],
  ['1FT','Ford'],['1FM','Ford'],['1FA','Ford'],['1F','Ford'],['2F','Ford'],['3F','Ford'],['1L','Lincoln'],['5L','Lincoln'],['1C4','Jeep'],['1C6','Ram'],['3C6','Ram'],['1C3','Dodge'],['2C3','Dodge'],['1J','Jeep'],['1C','Stellantis'],['2C','Stellantis'],['3C','Stellantis'],
  ['4T','Toyota'],['5T','Toyota'],['2T','Toyota'],['JT','Toyota'],['1H','Honda'],['2H','Honda'],['5J','Honda'],['JH','Honda'],['19X','Honda'],['1N','Nissan'],['3N','Nissan'],['5N1','Nissan'],['JN','Nissan'],
  ['KM','Hyundai'],['5NP','Hyundai'],['5NM','Hyundai'],['KN','Kia'],['5X','Kia'],['WBA','BMW'],['WBS','BMW'],['5UX','BMW'],['WDD','Mercedes-Benz'],['WDC','Mercedes-Benz'],['4JG','Mercedes-Benz'],['55S','Mercedes-Benz'],['W1K','Mercedes-Benz'],
  ['WVW','Volkswagen'],['WVG','Volkswagen'],['3VW','Volkswagen'],['1VW','Volkswagen'],['WAU','Audi'],['WA1','Audi'],['JM','Mazda'],['JF','Subaru'],['4S','Subaru'],['5YJ','Tesla'],['7SA','Tesla'],['SAL','Land Rover'],['SAJ','Jaguar'],['YV','Volvo'],['JA','Mitsubishi'],['WP0','Porsche'],['WP1','Porsche'],['ZFA','Fiat'],['KL','Chevrolet']];
const offlineMake = v => (WMI.find(([p]) => v.startsWith(p)) || [, ''])[1];
const tc = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\bBmw\b|\bGmc\b/g, m => m.toUpperCase());

async function decodeVin(v) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${v}?format=json`, { signal: ctl.signal });
    const d = (await r.json()).Results[0];
    if (!d.Make) throw 0;
    const eng = [d.DisplacementL && (+d.DisplacementL).toFixed(1) + 'L', d.EngineCylinders && d.EngineCylinders + '-cyl', d.FuelTypePrimary && d.FuelTypePrimary !== 'Gasoline' && d.FuelTypePrimary].filter(Boolean).join(' ');
    const trim = d.Trim || d.Series || '';
    return { year: +d.ModelYear || offlineYear(v), make: tc(d.Make), model: d.Model || '', trim: trim.includes('/') ? '' : trim,
      tags: [d.BodyClass, eng, d.DriveType, d.ElectrificationLevel].filter(Boolean), offline: false };
  } catch {
    return { year: offlineYear(v), make: offlineMake(v), model: '', trim: '', tags: [], offline: true };
  } finally { clearTimeout(t); }
}
function parseTyped(s) {
  const m = s.match(/\b(19[5-9]\d|20\d\d)\b/);
  const w = s.replace(m ? m[0] : '', '').trim().replace(/\s+/g, ' ').split(' ');
  return { year: m ? +m[1] : null, make: tc(w[0] || ''), model: w.slice(1).join(' '), trim: '', tags: [], offline: false };
}
function newCar(id, vin, info, lot, miles) {
  const now = Date.now();
  return { id, vin, ...info, lot: lot || '', miles: miles || null, listings: [], fetch: null, myMax: '', notes: '', verdict: '', added: now, updated: now };
}

// ---------- Marketplace search ----------
const searchText = c => {
  const base = [c.make, c.model].filter(Boolean).join(' ');
  return +settings.spread ? base : [c.year, base].filter(Boolean).join(' ');
};
const cityslug = () => settings.city.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
// Marketplace's own vehicle filters: model-year range keeps the pull on the right year.
const fbUrl = c => {
  const p = new URLSearchParams({ query: searchText(c) });
  if (c.year) { p.set('minYear', c.year - +settings.spread); p.set('maxYear', c.year + +settings.spread); }
  p.set('exact', 'false');
  return `https://www.facebook.com/marketplace/${cityslug() ? cityslug() + '/' : ''}search?${p}`;
};

const num = v => { const n = parseFloat(String(v ?? '').replace(/[^0-9.]/g, '')); return isNaN(n) ? null : n; };
function milesOf(it) {
  const o = it.vehicle?.odometer?.value; if (num(o)) return Math.round(num(o));
  const subs = (it.custom_sub_titles_with_rendering_flags || it.subtitles || []).map(s => s?.subtitle ?? s).join(' ');
  const m = subs.match(/([\d.,]+)\s*(k)?\s*(miles|mi\b|km)/i);
  return m ? Math.round(num(m[1]) * (m[2] ? 1000 : 1)) : null;
}
function itemUrl(it) {
  const u = it.listingUrl || it.itemUrl || it.url || (it.id && `https://www.facebook.com/marketplace/item/${it.id}`);
  return typeof u === 'string' && /^https:\/\/(www\.|m\.)?facebook\.com\//.test(u) ? u : null;
}
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Versions that sell for a different price (a Camry Hybrid in a Camry search). Hidden only when this car isn't one.
const VARIANTS = [['hybrid', /\bhybrid\b|\bhev\b/], ['plug-in', /\bphev\b|plug[\s-]?in|\bprime\b|\b4xe\b|\benergi\b/],
  ['electric', /\b(ev|bev|e-tron|lightning)\b|\belectric\b(?![\s-]*(seats?|windows?|mirrors?|locks?|power|steering|brakes?|start|tailgate))/],   // not "electric seats"
  ['amg', /\bamg\b(?![\s-]*(line|pkg|package|sport|styling|wheels|trim))/],     // "AMG Line" C300s are still C300s
  ...'hellcat srt trackhawk raptor trx shelby gt500 z06 zr1 nismo sti type-r trd-pro'.split(' ').map(w => [w.replace('-', ' '), new RegExp('\\b' + w.replace('-', '[\\s-]?') + '\\b')])];
const carWords = c => [c.model, c.trim, ...(c.tags || [])].join(' ').toLowerCase();
function variantOf(t, c) {
  const lt = String(t || '').toLowerCase(), cw = carWords(c);
  const v = VARIANTS.find(([, re]) => re.test(lt) && !re.test(cw));
  return v ? 'other version: ' + v[0] : '';
}
// Re-check saved listings when the setting changes (leaves your own taps alone).
function reVariants() {
  for (const c of Object.values(cars)) for (const l of c.listings) {
    if (l.m || l.k || (l.x && !l.x.startsWith('other version'))) continue;
    l.x = +settings.variants ? variantOf(l.t, c) : '';
  }
  saveAll();
}

// Turn raw scraper items into listings, hiding ones that don't match this car.
function toListings(items, c) {
  const sp = +settings.spread, key = norm((c.model || '').split(/\s+/)[0]);
  const seen = new Set();
  const out = items.map(it => {
    const p = num(it.price) ?? num(it.listing_price?.amount);
    const t = String(it.marketplace_listing_title || it.custom_title || it.title || '').slice(0, 140);
    return { p: p && Math.round(p), t, mi: milesOf(it), u: itemUrl(it), id: it.id };
  }).filter(l => l.p && !(l.id && seen.has(l.id)) && (l.id ? seen.add(l.id) : true));
  const twins = new Set();                                       // same car reposted: same price + same miles (or title)
  for (const l of out) {
    const y = l.t.match(/\b(19[5-9]\d|20[0-4]\d)\b/);
    const twin = `${l.p}|${l.mi ?? norm(l.t)}`;
    if (twins.has(twin)) { l.x = 'duplicate'; continue; }
    twins.add(twin);
    if (l.p < 1000) l.x = 'too low';
    else if (key && !norm(l.t).includes(key)) l.x = 'other model';
    else if (c.year && y && Math.abs(+y[1] - c.year) > sp) l.x = 'other year';
    else if (+settings.variants) l.x = variantOf(l.t, c);
  }
  const med = stats(out.filter(l => !l.x).map(l => l.p))?.med;
  if (med) for (const l of out) if (!l.x && (l.p < med * .4 || l.p > med * 2.5)) l.x = 'outlier';
  return out;
}

// ---------- Apify ----------
// A pasted key can carry spaces or invisible characters, and the shortened key Apify shows
// ("apify_api_39Ak…DR2D") has a "…" that phones refuse to send at all (a TypeError). Catch those first.
const keyClean = () => settings.token.replace(/[\s​-‍⁠﻿]/g, '');
function keyProblem() {
  const k = keyClean();
  if (!k) return 'Add your Apify key in Settings.';
  if (/…|\.\.\.|•/.test(k)) return 'That is the shortened key (it has "…" in it). On Apify, click Create a new token and copy the full key from the pop-up.';
  if (/[^\x21-\x7E]/.test(k)) return 'The key has odd characters in it. Copy it again from Apify.';
  return '';
}
async function apify(path, opt = {}) {
  return fetch('https://api.apify.com/v2/' + path, { ...opt, headers: { ...(opt.headers || {}), Authorization: 'Bearer ' + keyClean() } });
}
async function scrape(c) {
  const per = +settings.per || 30, a = actor(), input = a.input(c, per);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 200000);
  try {
    // run-sync: starts the run, waits for it, and returns the listings in one request (no polling)
    const r = await apify(`acts/${a.id}/run-sync-get-dataset-items?timeout=180&maxItems=${per}&maxTotalChargeUsd=${(costPer() * 2).toFixed(2)}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal: ctl.signal });
    if (r.status === 401) throw new Error('Apify rejected the key. Open Settings and tap Test to see why');
    if (r.status === 402 || r.status === 403) throw new Error('Out of Apify credit or plan limit');
    if (r.status === 408) throw new Error('Facebook was slow. Try again');
    if (!r.ok) throw new Error('Apify error ' + r.status);
    const items = await r.json();
    if (!Array.isArray(items)) throw new Error('Unexpected reply from Apify');
    return items;
  } catch (e) {
    throw e.name === 'AbortError' ? new Error('Timed out. Try again') : e.name === 'TypeError' ? new Error(keyProblem() || 'No connection. Check signal and try again') : e;
  } finally { clearTimeout(t); }
}

// ---------- pull queue (3 at a time) ----------
const queue = []; let active = 0; const batch = { total: 0, done: 0 };
const setupNeed = () => keyProblem() ? 'token' : !cityslug() ? 'city' : '';   // the Settings box still to fill before prices can be pulled
function openSetup() {
  const k = setupNeed(); $('setCard').open = true;
  if (k === 'token') $('keyInfo').textContent = keyProblem();
  $(k || 'setCard').scrollIntoView({ block: 'center' }); if (k) $(k).focus({ preventScroll: true });
}
function canPull() {
  const k = setupNeed(); if (!k) return true;
  toast(k === 'token' ? keyProblem() : 'Set your Marketplace city in Settings'); openSetup(); return false;
}
// First-time guide. Shown or hidden only on open and on a lookup, so the page doesn't jump while you type in Settings.
function renderSetup(place) {
  const k = setupNeed();
  $('suKey').classList.toggle('ok', !keyProblem()); $('suCity').classList.toggle('ok', !!cityslug());
  $('suGo').textContent = k === 'token' ? 'Add the key in Settings' : 'Add the city in Settings'; $('suGo').classList.toggle('hide', !k);
  $('suNote').textContent = k ? 'Until then you can still scan and save cars, open Marketplace and add prices by hand.' : 'All set. Scan or type a car to see its average price.';
  if (place) $('setup').classList.toggle('hide', !k);
}
function enqueue(ids, quiet) {
  if (!canPull()) return;
  for (const id of ids) {
    const c = cars[id]; if (!c || queue.includes(id) || c.fetch?.s === 'run') continue;
    queue.push(id); c.fetch = { s: 'queued', at: c.fetch?.at }; batch.total++;
  }
  saveAll(); renderCurrent(); pump();
}
function pump() {
  while (active < CONCURRENCY && queue.length) {
    const id = queue.shift(); active++;
    pull(id).finally(() => { active--; batch.done++; if (!active && !queue.length) { batch.total = batch.done = 0; } renderBatch(); pump(); });
  }
  renderBatch();
}
async function pull(id) {
  const c = cars[id]; if (!c) return;
  const prevAt = c.pulledAt || c.fetch?.at || c.updated;   // when the prices on screen were pulled
  c.fetch = { s: 'run', start: Date.now() }; saveAll(); if (current?.id === id) renderCurrent();
  try {
    if (c.vin && c.offline && !c.model) {                        // saved without the model (no signal): look it up now, or the search would average every car of that make
      const info = await decodeVin(c.vin); if (!cars[id]) return;
      if (info.offline) throw new Error("Couldn't look up this VIN's model, so there is no price yet. Check signal and try again, or type the year, make and model");
      Object.assign(c, info, { listings: c.listings.filter(l => l.m), hist: [] }); saveAll(); if (current?.id === id) renderCurrent();
    }
    const items = await scrape(c);
    if (!cars[id]) return;
    const got = toListings(items, c), old = value(c);
    if (old && got.some(l => !l.x)) c.hist = [{ at: prevAt, avg: Math.round(old.avg), med: Math.round(old.med), n: old.n }, ...(c.hist || [])].slice(0, 5);   // last pulls, for "did prices drop?"
    c.listings = [...c.listings.filter(l => l.m), ...got];
    c.fetch = { s: 'done', at: Date.now(), n: got.length };
    if (got.length) c.pulledAt = c.fetch.at;
    if (!got.length) c.fetch = { s: 'err', msg: NONE };
  } catch (e) {
    console.error(e);
    if (cars[id]) c.fetch = { s: 'err', msg: e instanceof TypeError ? "Couldn't read the listings Apify sent back. Try again" : e.message };
  }
  if (cars[id]) touch(c);
  if (current?.id === id) { renderCurrent(); if (c.fetch.s === 'done') navigator.vibrate?.([40, 60, 40]); }
}
function renderBatch() {
  renderRetry();
  const on = batch.total > 1;
  $('batch').classList.toggle('hide', !on); if (!on) return;
  $('batchTxt').textContent = `Pulling prices: ${batch.done} of ${batch.total} cars done`;
  $('batchBar').style.width = (batch.done / batch.total * 100) + '%';
}

// Cars left without a price by a failed VIN lookup or pull (no signal, app closed): one tap tries them all again.
// Skips cars Facebook had no listings for, since asking again would likely spend credit for nothing.
const NONE = 'No Marketplace listings found for this search';
const failed = () => Object.values(cars).filter(c => c.fetch?.s === 'err' && c.fetch.msg !== NONE && !live(c).length);
function renderRetry() {
  const n = active || queue.length ? 0 : failed().length;        // wait until the pulls in progress are done
  $('retryBtn').classList.toggle('hide', !n);
  $('retryBtn').textContent = `Retry ${n} failed car${n === 1 ? '' : 's'} (~${money0(n * costPer())})`;
}

// ---------- stats ----------
function stats(a) {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), h = s.length >> 1;
  return { lo: s[0], hi: s[s.length - 1], med: s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2, avg: s.reduce((t, x) => t + x, 0) / s.length };
}
const live = c => c.listings.filter(l => !l.x);
const suggest = med => Math.max(0, med * (1 - (+mg() || 0) / 100) - (+fe() || 0));
// Mileage: fit asking price against miles, then move every counted listing to this car's miles.
const MI_OK = m => m >= 500 && m < 500000;
function value(c) {
  const on = live(c), st = stats(on.map(l => l.p)); if (!st) return null;
  const pts = on.filter(l => MI_OK(l.mi));
  const v = { ...st, n: on.length, pts, base: st.med, how: 'median', slope: null, adj: null, near: null };
  if (pts.length >= 5) {
    const mx = pts.reduce((s, l) => s + l.mi, 0) / pts.length, my = pts.reduce((s, l) => s + l.p, 0) / pts.length;
    let sxy = 0, sxx = 0; for (const l of pts) { sxy += (l.mi - mx) * (l.p - my); sxx += (l.mi - mx) ** 2; }
    const ms = pts.map(l => l.mi), spread = Math.max(...ms) - Math.min(...ms);
    if (sxx && spread >= 20000 && sxy < 0) v.slope = Math.max(-0.3, sxy / sxx);   // $ per mile, capped at 30¢
    v.a = my - (v.slope ?? 0) * mx;
  }
  const cm = +c.miles;
  if (MI_OK(cm)) {
    const near = pts.filter(l => Math.abs(l.mi - cm) <= 25000);
    v.near = { n: near.length, med: near.length ? stats(near.map(l => l.p)).med : null };
    if (v.slope != null) {
      v.adj = Math.round(Math.max(st.med * .25, stats(pts.map(l => l.p + v.slope * (cm - l.mi))).med) / 50) * 50;
      v.base = v.adj; v.how = 'miles';
    } else if (near.length >= 3) { v.base = v.near.med; v.how = 'near'; }
  }
  return v;
}
function parsePrices(s) {
  return s.split(/[\s;/|]+/).map(t => {
    t = t.toLowerCase().replace(/[$,]/g, '');
    const k = t.endsWith('k'); const n = parseFloat(k ? t.slice(0, -1) : t);
    return isNaN(n) ? null : Math.round(k ? n * 1000 : n < 1000 && t.includes('.') ? n * 1000 : n);
  }).filter(n => n && n >= 300 && n < 2e6);
}

// ---------- rendering ----------
const title = c => [c.year, c.make, c.model, c.trim].filter(Boolean).join(' ') || 'Unknown vehicle';
let tick = null, lstKey = null;
function renderStatus(c) {
  const f = c.fetch, el = $('fStatus');
  $('pullBtn').classList.toggle('next', !f && !live(c).length && !setupNeed());   // never pulled: this is the button to tap
  clearInterval(tick); el.className = 'status';
  if (!f && !live(c).length) {                                   // saved but never pulled: say why there is no price
    const k = setupNeed();
    el.innerHTML = `<span style="flex:1">${k === 'token' ? 'No price yet. Prices need a working Apify key' : k ? 'No price yet. Set your Marketplace city first' : 'No price yet. Tap Pull prices'}</span>${k ? '<button type="button">Settings</button>' : ''}`;
    $('pullBtn').textContent = 'Pull prices'; $('pullBtn').disabled = false; return;
  }
  if (!f || f.s === 'done') {
    el.classList.toggle('hide', !(f?.s === 'done'));
    el.classList.toggle('ok', live(c).length > 0);              // prices are in: just a small line above the average
    if (f?.s === 'done') el.innerHTML = `<span>${esc(f.n)} listing${f.n === 1 ? '' : 's'} pulled ${esc(ago(f.at))}${live(c).length ? '' : '. None match this car. Tap a crossed-out price below to count it'}</span>`;
    $('pullBtn').textContent = f ? 'Refresh' : 'Pull prices'; $('pullBtn').disabled = false; return;
  }
  $('pullBtn').disabled = f.s !== 'err'; $('pullBtn').textContent = f.s === 'err' ? 'Try again' : 'Pulling…';
  if (f.s === 'err') { el.classList.add('err'); el.textContent = f.msg; return; }
  el.innerHTML = `<span class="spin"></span><span>${f.s === 'queued' ? 'Waiting in line…' : 'Pulling Marketplace prices… <span aria-hidden="true"></span>'}</span>`;
  if (f.s !== 'run') return;
  const sec = el.querySelector('[aria-hidden]'), draw = () => { sec.textContent = Math.round((Date.now() - f.start) / 1000) + 's'; };   // only the seconds change, so screen readers say it once
  draw(); tick = setInterval(draw, 1000);
}
function ago(t) { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; }

// VIN, lot and miles under the car's name. Lines break between parts, never inside one.
const subLine = c => [c.vin, auc() && c.lot && 'Lot ' + c.lot, c.miles && (+c.miles).toLocaleString('en-US') + ' mi'].filter(Boolean).map(t => `<span class="nw">${esc(t)}</span>`).join(' · ');
function renderCurrent() {
  const c = current; $('cur').classList.toggle('hide', !c); if (!c) { clearInterval(tick); return; }
  $('vTitle').textContent = title(c);
  $('vSub').innerHTML = subLine(c);
  $('vTags').innerHTML = (c.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('') + (c.offline ? '<span class="tag">Offline decode. Check the model</span>' : '');
  $('fbLink').href = fbUrl(c);
  renderStatus(c);

  const sorted = c.listings.map((l, i) => ({ ...l, i })).sort((a, b) => a.p - b.p);
  const web = sorted.filter(l => !l.m).length, hand = sorted.length - web;
  $('lstWrap').classList.toggle('hide', !sorted.length);
  $('lstSum').textContent = web ? `See ${web} listing${web > 1 ? 's' : ''}${hand ? ` + ${hand} by hand` : ''}` : `${hand} price${hand > 1 ? 's' : ''} added by hand`;
  $('lstTip').textContent = [web && 'Tap a price to count it or leave it out.', hand && 'Tap a price you added by hand to remove it.'].filter(Boolean).join(' ');
  const key = c.id + '|' + (c.pulledAt || '');                 // new car or new pull: start closed, unless nothing counts yet or it's all hand-added
  if (key !== lstKey) { lstKey = key; $('lstWrap').open = !web || !live(c).length; }
  $('lst').innerHTML = sorted.map(l => `<li><a ${l.u ? `href="${esc(l.u)}" target="_blank" rel="noopener"` : ''}><span><span class="${l.x ? 'x' : ''}">${l.m ? 'Added by hand' : esc(l.t || 'Listing')}</span>${l.mi ? ` · <span class="nw">${kmi(l.mi)}</span>` : ''}${l.x ? ' (' + esc(l.x) + ')' : ''}</span></a>` +
    `<button type="button" class="chip${l.x ? ' x' : ''}${l.m ? ' m' : ''}" data-i="${l.i}" aria-label="${money(l.p)}, ${l.m ? 'added by hand. Remove' : l.x ? 'not counted. Count it' : 'counted. Leave it out'}">${money(l.p)}</button></li>`).join('');
  renderStats(c);
  $('myMax').value = c.myMax || ''; $('notes').value = c.notes || '';
  document.querySelectorAll('.verdict button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === c.verdict)));
  const left = Math.max(0, Math.ceil((c.added + WEEK - Date.now()) / 864e5));
  $('expires').textContent = `Saved on this phone. Clears in ${left} day${left === 1 ? '' : 's'}.`;
}
function renderStats(c) {
  const on = live(c), v = value(c); $('stats').classList.toggle('hide', !v); if (!v) return;
  $('sLo').textContent = money(v.lo); $('sMed').textContent = money(v.med); $('sHi').textContent = money(v.hi);
  const span = v.hi - v.lo || 1, pos = x => ((x - v.lo) / span * 100).toFixed(1) + '%';
  $('scale').innerHTML = on.map(l => `<i style="left:${pos(l.p)}"></i>`).join('') + `<i class="a" style="left:${pos(v.med)}"></i><i class="m" style="left:${pos(v.avg)}"></i>`;
  const avg = Math.round(v.avg / 50) * 50, gap = (v.avg - v.med) / v.med;
  $('sCnt').textContent = v.n > 1 ? `Average of ${v.n} listings` : 'Only 1 listing';
  $('sMean').textContent = money(avg);
  $('sAvg').innerHTML = (v.n >= 4 && Math.abs(gap) >= .08 ? `<p>${gap > 0 ? 'A few high prices pull the average up' : 'A few low prices pull the average down'}. The median, ${money(v.med)}, is the safer guide.</p>` : '') + histLine(c, v);
  $('sHid').innerHTML = hiddenLine(c);
  if (document.activeElement !== $('cMiles')) $('cMiles').value = c.miles ? (+c.miles).toLocaleString('en-US') : '';

  const cm = +c.miles, mm = stats(v.pts.map(l => l.mi)), per10 = v.slope != null ? Math.round(-v.slope * 10000 / 50) * 50 : null;
  const lines = [], more = [];                                   // more: behind "How miles change the price"
  if (v.how === 'miles') lines.push(`<div>Worth about <b class="big2">${money(v.adj)}</b> at ${kmi(cm)}</div>`);
  else if (v.how === 'near') lines.push(`<div>Worth about <b class="big2">${money(v.base)}</b>, from ${v.near.n} listings within 25k mi</div>`);
  if (mm) more.push(`<p>${v.pts.length} of ${v.n} listings show miles · typical ${kmi(Math.round(mm.med))} (${kmi(mm.lo)}–${kmi(mm.hi)})</p>`);
  if (per10) more.push(`<p>Each 10k miles ≈ <b>−${money(per10)}</b> in asking price</p>`);
  else if (v.pts.length >= 5) more.push('<p>No clear mileage effect in these listings</p>');
  if (MI_OK(cm) && mm) more.push(`<p>This car is ${cm < mm.med ? kmi(Math.round(mm.med - cm)) + ' below' : kmi(Math.round(cm - mm.med)) + ' above'} typical${v.near?.n ? ` · ${v.near.n} within 25k mi, median ${money(v.near.med)}` : ' · none within 25k mi'}</p>`);
  if (!MI_OK(cm) && v.pts.length >= 3) lines.push('<p>Enter this car\'s miles to adjust the price.</p>');
  if (!v.pts.length) lines.push('<p>These listings don\'t show miles, so the price can\'t be adjusted.</p>');
  $('milOut').innerHTML = lines.join(''); $('milInfo').innerHTML = more.join(''); $('milMore').classList.toggle('hide', !more.length);
  drawChart(v, cm);

  $('sMax').textContent = money(suggest(v.base));
  const hidden = c.listings.length - on.length;
  const basis = v.how === 'miles' ? `the ${kmi(cm)} price` : v.how === 'near' ? 'similar-miles median' : 'median';
  $('maxNote').textContent = `From ${on.length} Marketplace listing${on.length > 1 ? 's' : ''}${hidden ? ` (${hidden} hidden)` : ''} · ${basis} minus ${mg()}% and ${money(+fe())} ${auc() ? "fees" : "costs"}`;
}
// Why listings aren't counted, in one line ("2 hybrids, 1 duplicate not counted").
const XN = { 'too low': 'under $1,000', 'hidden by you': 'hidden by you', electric: 'EV', 'trd pro': 'TRD Pro', 'type r': 'Type R' };
const xName = (r, n) => {
  r = r.replace('other version: ', '');
  const w = XN[r] || (/^(amg|srt|trx|sti|gt500|z06|zr1)$/.test(r) ? r.toUpperCase() : /^(hybrid|plug-in|other|duplicate|outlier)/.test(r) ? r : tc(r));
  return `${n} ${w}${n > 1 && !/^(under|hidden)/.test(w) ? 's' : ''}`;
};
function hiddenLine(c) {
  const n = {}; for (const l of c.listings) if (l.x) n[l.x] = (n[l.x] || 0) + 1;
  const parts = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([r, k]) => xName(r, k));
  return parts.length ? `Not counted: ${esc(parts.join(', '))}. Open the listings to count one.` : '';
}
// Compare with the pull before this one (kept up to 7 days with the car).
const moved = (c, v) => c.hist?.[0] ? Math.round((v.avg - c.hist[0].avg) / 50) * 50 : 0;   // $ change in the average since then
function histLine(c, v) {
  const h = c.hist?.[0]; if (!h) return '';
  const d = moved(c, v);
  return `<p class="hist">Last pull ${esc(ago(h.at))}: average ${money(Math.round(h.avg / 50) * 50)} of ${esc(h.n)} · ${d ? `<span class="nw">now <b>${d < 0 ? '▼ ' + money(-d) + ' lower' : '▲ ' + money(d) + ' higher'}</b></span>` : 'no real change'}</p>`;
}
// Plain-text price summary to send to someone. Leaves out the bid / offer limit, your max, notes and VIN: it may go to the seller.
function shareText(c) {
  const v = value(c); if (!v) return '';
  const cm = +c.miles, at = c.pulledAt || c.fetch?.at, web = live(c).some(l => !l.m), r50 = n => money(Math.round(n / 50) * 50);
  return [title(c) + (cm ? ` · ${cm.toLocaleString('en-US')} mi` : ''),
    `Average asking price${web ? ' on Facebook Marketplace' : ''}: ${r50(v.avg)} (${v.n} listing${v.n > 1 ? 's' : ''})`,
    v.n > 1 && `Low ${money(v.lo)} · Median ${money(v.med)} · High ${money(v.hi)}`,
    v.how !== 'median' && `Similar miles: about ${money(v.base)}`,
    web && at && `Prices from ${new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`].filter(Boolean).join('\n');
}
async function shareCar() {
  const text = current && shareText(current); if (!text) return;
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast('Price copied. Paste it in a message'); }
  } catch (e) { if (e.name !== 'AbortError') toast("Couldn't share on this phone"); }   // AbortError: you closed the share menu
}
// Every saved car as a spreadsheet file. Made on the phone: it only goes where you send it.
const cell = s => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };   // the ' stops a spreadsheet running text as a formula
function csvText() {
  const r = n => n == null ? '' : Math.round(n), head = ['Lot', 'Year', 'Make', 'Model', 'Trim', 'VIN', 'Miles', 'Average asking price', 'Low', 'Median', 'High', 'Listings', 'Similar-miles price',
    auc() ? 'Bid up to' : 'Offer up to', auc() ? 'My max bid' : 'My max offer', 'Decision', 'Notes', 'Prices pulled'];
  const rows = sortedCars().map(c => {
    const v = value(c), at = v && (c.pulledAt || c.fetch?.at);
    return [c.lot, c.year, c.make, c.model, c.trim, c.vin, c.miles, v && Math.round(v.avg / 50) * 50, r(v?.lo), r(v?.med), r(v?.hi), v?.n, v && v.how !== 'median' ? r(v.base) : '',
      v && r(suggest(v.base)), c.myMax, tc(c.verdict || ''), c.notes, at ? new Date(at).toLocaleDateString('en-CA') : ''];
  });
  return [head, ...rows].map(x => x.map(cell).join(',')).join('\r\n');
}
async function exportCsv() {
  const name = `lot-check-${new Date().toLocaleDateString('en-CA')}.csv`, file = new File(['\ufeff' + csvText()], name, { type: 'text/csv' });
  try {
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
  } catch (e) { if (e.name === 'AbortError') return; }           // you closed the share menu; anything else: save the file instead
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Saved ' + name);
}
function drawChart(v, cm) {
  const svg = $('mChart'), pts = v.pts; svg.classList.toggle('hide', pts.length < 3); if (pts.length < 3) return;
  const W = 320, H = 150, L = 40, R = 10, T = 8, B = 22;
  const xs = pts.map(l => l.mi).concat(MI_OK(cm) ? [cm] : []), ys = pts.map(l => l.p).concat(v.adj ? [v.adj] : []);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const px = (x1 - x0) * .06 || 5000, py = (y1 - y0) * .08 || 500; x0 = Math.max(0, x0 - px); x1 += px; y0 = Math.max(0, y0 - py); y1 += py;
  const X = m => (L + (m - x0) / (x1 - x0) * (W - L - R)).toFixed(1), Y = p => (H - B - (p - y0) / (y1 - y0) * (H - T - B)).toFixed(1);
  const k = n => n >= 1000 ? Math.round(n / 1000) + 'k' : String(Math.round(n));
  let s = `<line class="ax" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/><line class="ax" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/>`;
  s += `<text x="${L - 4}" y="${+Y(y1) + 8}" text-anchor="end">$${k(y1)}</text><text x="${L - 4}" y="${H - B}" text-anchor="end">$${k(y0)}</text>`;
  s += `<text x="${L}" y="${H - 6}">${k(x0)} mi</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${k(x1)} mi</text>`;
  if (v.slope != null) { const f = m => v.a + v.slope * m; s += `<line class="tr" x1="${X(x0)}" y1="${Y(f(x0))}" x2="${X(x1)}" y2="${Y(f(x1))}"/>`; }
  s += pts.map(l => `<circle class="d" cx="${X(l.mi)}" cy="${Y(l.p)}" r="3.5"><title>${money(l.p)} · ${kmi(l.mi)}</title></circle>`).join('');
  if (MI_OK(cm)) {
    s += `<line class="car" x1="${X(cm)}" y1="${T}" x2="${X(cm)}" y2="${H - B}"/>`;
    if (v.adj) s += `<circle class="cd" cx="${X(cm)}" cy="${Y(v.adj)}" r="6"><title>This car: ${money(v.adj)}</title></circle>`;
  }
  svg.innerHTML = s;
}
const sortedCars = () => Object.values(cars).sort((a, b) => (a.lot && b.lot && !isNaN(a.lot) && !isNaN(b.lot)) ? a.lot - b.lot : b.updated - a.updated);
function renderList() {
  const all = sortedCars();
  const f = $('filter').value.trim().toLowerCase();
  const shown = f ? all.filter(c => [title(c), c.vin, c.lot, c.notes].join(' ').toLowerCase().includes(f)) : all;
  $('count').textContent = `${all.length} saved`;
  $('empty').classList.toggle('hide', all.length > 0);
  $('filter').classList.toggle('hide', all.length < 6);
  $('csvBtn').classList.toggle('hide', !all.length); renderRetry();
  const at = document.activeElement?.closest?.('#list button')?.dataset.id;   // the list is redrawn: keep keyboard focus on the same car
  $('list').innerHTML = shown.map(c => {
    const v = value(c), s = c.fetch?.s, d = v ? moved(c, v) : 0;
    const right = v ? 'avg ' + money(Math.round(v.avg / 50) * 50) : s === 'run' ? 'pulling…' : s === 'queued' ? 'queued' : s === 'done' ? 'no match' : 'no price';
    return `<li><button type="button" data-id="${esc(c.id)}"><span class="dot ${esc(c.verdict || '')}"${c.verdict ? ` role="img" aria-label="${esc(tc(c.verdict))}"` : ''}></span>
      <span class="t"><b>${esc(title(c))}</b><span>${[auc() && c.lot && 'Lot ' + c.lot, c.miles && kmi(+c.miles), c.vin ? '…' + c.vin.slice(-6) : 'typed'].filter(Boolean).map(t => `<span class="vn">${esc(t)}</span>`).join(' · ')}</span></span>
      <span class="p">${esc(right)}${d ? `<i title="${money(Math.abs(d))} ${d < 0 ? 'lower' : 'higher'} than the last pull">${d < 0 ? '▼' : '▲'}</i>` : ''}<span>${c.myMax ? 'max ' + money(+c.myMax) : v ? (auc() ? 'bid ≤ ' : 'offer ≤ ') + money(suggest(v.base)) : s === 'err' ? 'tap to see why' : !s ? 'not pulled' : ''}</span></span></button></li>`;
  }).join('');
  if (at) [...$('list').querySelectorAll('button')].find(b => b.dataset.id === at)?.focus({ preventScroll: true });
}
let tt; function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }
function showErr(m) { $('err').textContent = m; $('err').classList.toggle('hide', !m); }
const show = c => { current = c; renderCurrent(); $('cur').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };

// ---------- lookup ----------
async function lookup(raw, fromScan) {
  showErr('');
  const s = String(raw).trim(); if (!s) return;
  renderSetup(true);
  const typedVin = s.toUpperCase().replace(/\s/g, '');
  const vin = fromScan ? cleanScan(s) : (vinOk(typedVin) ? typedVin : null);
  if (fromScan && !vin) { showErr('That barcode is not a VIN. Try the other label, or type it.'); return; }
  const lot = $('lot').value.trim(), miles = +$('miles').value.replace(/\D/g, '') || null;
  const id = vin || 'T:' + s.toLowerCase().replace(/\s+/g, ' ');
  $('q').value = ''; $('lot').value = ''; $('miles').value = '';
  let c = cars[id];
  if (c) {                                           // seen this week (or on the run list): instant
    if (lot) c.lot = lot; if (miles) c.miles = miles;
    touch(c); show(c);
    toast(live(c).length ? 'Prices ready' : 'Already saved');
  } else {
    if (vin && !checkDigitOk(vin)) toast('Check digit off. Double-check the VIN');
    current = null; $('cur').classList.remove('hide'); $('vTitle').textContent = 'Decoding…'; $('vSub').textContent = ''; $('vTags').innerHTML = '';
    const info = vin ? await decodeVin(vin) : parseTyped(s);
    c = cars[id] = newCar(id, vin, info, lot, miles);
    touch(c); show(c);
  }
  if (settings.auto === '1' && !c.fetch && !live(c).length && !setupNeed()) enqueue([id]);
}

// ---------- run list ----------
let pending = [];
function parseRunList(text) {
  const out = [], seen = new Set();
  for (const line of text.split(/\r?\n/)) {
    const up = line.toUpperCase();
    const vm = up.match(/(?<![A-Z0-9])[A-HJ-NPR-Z0-9]{17}(?![A-Z0-9])/); if (!vm) continue;
    const vin = vm[0]; if (seen.has(vin)) continue; seen.add(vin);
    const before = up.slice(0, vm.index).match(/\b\d{1,5}\b/);
    const after = line.slice(vm.index + 17).match(/\b\d{1,3}(?:,\d{3})+\b|\b\d{1,3}(?:\.\d)?\s?k\b|\b\d{4,6}\b/gi) || [];
    const mi = after.map(t => /k$/i.test(t) ? parseFloat(t) * 1000 : +t.replace(/,/g, '')).find(n => n >= 500 && n < 500000 && !(n >= 1950 && n <= 2049));
    out.push({ vin, lot: before ? before[0] : '', miles: mi ? Math.round(mi) : null });
  }
  return out;
}
$('rlFile').onchange = async e => { const f = e.target.files[0]; if (f) { $('rlText').value = await f.text(); $('rlCheck').click(); } };
$('rlCheck').onclick = () => {
  pending = parseRunList($('rlText').value);
  for (const p of pending) if (cars[p.vin]) { if (p.lot) cars[p.vin].lot = p.lot; if (p.miles) cars[p.vin].miles = p.miles; }
  saveAll();
  const fresh = pending.filter(p => !cars[p.vin] || !live(cars[p.vin]).length);
  $('rlGoRow').classList.toggle('hide', !fresh.length);
  if (!pending.length) { $('rlInfo').textContent = 'No VINs found. Each line needs a 17-character VIN.'; return; }
  const have = pending.length - fresh.length;
  $('rlInfo').textContent = `Found ${pending.length} VIN${pending.length > 1 ? 's' : ''}${have ? `, ${have} already priced` : ''}.` +
    (fresh.length ? ` Pulling ${fresh.length} costs about ${money0(fresh.length * costPer())} of Apify credit and takes roughly ${Math.max(1, Math.ceil(fresh.length / CONCURRENCY * 0.75))} min.` : '');
  $('rlGo').textContent = `Add ${fresh.length} car${fresh.length > 1 ? 's' : ''} and pull prices`;
  pending = fresh;
};
const money0 = n => '$' + n.toFixed(2);
$('rlGo').onclick = async () => {
  if (!canPull()) return;
  const list = pending; pending = []; $('rlGoRow').classList.add('hide');
  $('rlInfo').textContent = `Decoding ${list.length} VINs…`;
  const ids = [];
  for (let i = 0; i < list.length; i += 5) {                      // decode 5 at a time
    await Promise.all(list.slice(i, i + 5).map(async ({ vin, lot, miles }) => {
      if (!cars[vin]) cars[vin] = newCar(vin, vin, await decodeVin(vin), lot, miles);
      else { if (lot) cars[vin].lot = lot; if (miles) cars[vin].miles = miles; }
      ids.push(vin);
    }));
    $('rlInfo').textContent = `Decoding VINs… ${Math.min(i + 5, list.length)} of ${list.length}`;
  }
  saveAll();
  $('rlInfo').textContent = `Added ${ids.length} cars. Pulling prices. You can close this section; progress shows under Saved this week. Keep the app open until it finishes.`;
  enqueue(ids);
};

// ---------- scanner ----------
let scanner = null, torchOn = false;
function makeScanner() {
  const F = Html5QrcodeSupportedFormats;
  return new Html5Qrcode('reader', { verbose: false, formatsToSupport: [F.CODE_39, F.CODE_128, F.DATA_MATRIX, F.QR_CODE, F.PDF_417],
    experimentalFeatures: { useBarCodeDetectorIfSupported: true } });
}
async function openScan() {
  if (typeof Html5Qrcode === 'undefined') { showErr('Scanner could not load (no signal?). Type the VIN instead.'); return; }
  $('scan').classList.remove('hide');
  scanner = scanner || makeScanner();
  try {
    await scanner.start({ facingMode: 'environment' },
      { fps: 15, qrbox: (w, h) => ({ width: Math.floor(w * .92), height: Math.max(80, Math.floor(h * .3)) }) },
      txt => { const v = cleanScan(txt); if (v) { navigator.vibrate?.(60); closeScan().then(() => lookup(v, true)); } }, () => {});
  } catch { await closeScan(); showErr('Camera unavailable. Allow camera access, use a photo, or type the VIN.'); }
}
async function closeScan() {
  $('scan').classList.add('hide'); torchOn = false;
  try { if (scanner?.isScanning) await scanner.stop(); } catch {}
}
$('scanBtn').onclick = openScan;
$('cancel').onclick = closeScan;
$('torch').onclick = async () => {
  try { torchOn = !torchOn; await scanner.applyVideoConstraints({ advanced: [{ torch: torchOn }] }); }
  catch { torchOn = false; toast('No light on this camera'); }
};
$('photoBtn').onclick = () => $('photo').click();
$('photo').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  await closeScan();
  try { lookup(await makeScanner().scanFile(f, false), true); }
  catch { showErr('No barcode found in that photo. Get closer and keep it sharp.'); }
};

// ---------- events ----------
$('form').onsubmit = e => { e.preventDefault(); lookup($('q').value, false); };
$('shareBtn').onclick = shareCar;
$('csvBtn').onclick = exportCsv;
$('retryBtn').onclick = () => enqueue(failed().map(c => c.id));
$('suGo').onclick = openSetup;
$('fStatus').onclick = e => { if (e.target.closest('button')) openSetup(); };
$('pullBtn').onclick = () => { if (current) enqueue([current.id]); };
$('pform').onsubmit = e => {
  e.preventDefault(); if (!current) return;
  const add = parsePrices($('pin').value); if (!add.length) return;
  current.listings.push(...add.map(p => ({ p, m: 1 }))); $('pin').value = ''; touch(current); renderCurrent();
};
$('lst').onclick = e => {
  const b = e.target.closest('.chip'); if (!b || !current) return;
  const l = current.listings[+b.dataset.i];
  if (l.m) current.listings.splice(+b.dataset.i, 1); else { l.k = l.x ? 1 : 0; l.x = l.x ? '' : 'hidden by you'; }   // k: you chose to count it
  touch(current); renderCurrent();
  if (!l.m) $('lst').querySelector(`[data-i="${b.dataset.i}"]`)?.focus({ preventScroll: true });   // the row was redrawn: keep your place
};
$('myMax').oninput = () => { if (current) { current.myMax = $('myMax').value.replace(/\D/g, ''); touch(current); } };
$('cMiles').oninput = () => {
  if (!current) return;
  current.miles = +$('cMiles').value.replace(/\D/g, '') || null; touch(current); renderStats(current);
  $('vSub').innerHTML = subLine(current);
};
$('cMiles').onblur = () => { if (current) renderStats(current); };
$('notes').oninput = () => { if (current) { current.notes = $('notes').value; touch(current); } };
document.querySelector('.verdict').onclick = e => {
  const b = e.target.closest('button'); if (!b || !current) return;
  current.verdict = current.verdict === b.dataset.v ? '' : b.dataset.v; touch(current); renderCurrent();
};
$('list').onclick = e => { const b = e.target.closest('button'); if (b && cars[b.dataset.id]) show(cars[b.dataset.id]); };
$('filter').oninput = renderList;
let armed = false;
$('clearAll').onclick = () => {
  if (!armed) { armed = true; $('clearAll').textContent = 'Tap again to delete everything'; setTimeout(() => { armed = false; $('clearAll').textContent = 'Clear all saved cars'; }, 3000); return; }
  queue.length = 0; cars = {}; current = null; save(KEY, cars); renderList(); renderCurrent(); armed = false; $('clearAll').textContent = 'Clear all saved cars'; toast('Cleared');
};
$('testKey').onclick = async () => {
  if (keyProblem()) { $('keyInfo').textContent = keyProblem(); return; }
  $('keyInfo').textContent = 'Checking…';
  try {
    const r = await apify('users/me');
    if (!r.ok) {
      const why = await r.json().then(j => j?.error?.message || '').catch(() => '');
      const k = keyClean(), peek = k.length > 18 ? `${k.slice(0, 14)}…${k.slice(-4)}` : '(too short)';
      throw new Error([
        r.status === 401 ? 'Apify rejected this key.' : `Apify error ${r.status}.`,
        why && `Apify says: "${why.slice(0, 120)}"`,
        `Saved key: ${peek}, ${k.length} characters. A full key is about 46 characters and should match the start and end shown on Apify's API & Integrations page.`,
        !k.startsWith('apify_api_') && 'API keys start with apify_api_. This may be your User ID instead.',
        r.status === 401 && 'If it matches, the key was probably deleted or replaced on Apify: create a new one.'
      ].filter(Boolean).join(' '));
    }
    const d = (await r.json()).data;
    $('keyInfo').textContent = `Works. Signed in to Apify as ${d.username}${d.plan?.id ? ' (' + d.plan.id + ' plan)' : ''}.`;
  } catch (e) { $('keyInfo').textContent = e.name === 'TypeError' ? 'No connection. Check signal and try again.' : e.message; }
};
for (const k of ['mode', 'token', 'scraper', 'city', 'spread', 'per', 'auto', 'variants', 'margin', 'fees']) {
  $(k).value = settings[sk(k)];
  $(k).oninput = $(k).onchange = () => { settings[sk(k)] = $(k).value; save(SKEY, settings); if (k === 'variants') reVariants(); if (k === 'mode') { $('margin').value = mg(); $('fees').value = fe(); }
    if (k === 'token') $('keyInfo').textContent = keyClean() ? keyProblem() || 'Key looks right. Tap Test to check it.' : ''; $('costEach').textContent = money0(costPer()); applyMode(); renderSetup(); if (current) renderCurrent(); renderList(); };
}
// Auction vs private seller: private hides the run list and lot #, and talks about offers instead of bids.
function applyMode() {
  document.body.classList.toggle('private', !auc());
  document.querySelectorAll('[data-a]').forEach(el => { el.textContent = auc() ? el.dataset.a : el.dataset.p; });
}
applyMode();
$('costEach').textContent = money0(costPer());

// ---------- start ----------
const gone = purge();
save(KEY, cars); renderList(); renderCurrent(); renderSetup(true);
if (gone) toast(`${gone} car${gone > 1 ? 's' : ''} older than a week cleared`);
setInterval(() => { if (purge()) { if (current && !cars[current.id]) current = null; renderList(); renderCurrent(); } }, 60 * 60 * 1000);
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
