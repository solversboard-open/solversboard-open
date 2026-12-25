// The sums: electricity, backup power, paint and journeys. Plain numbers in, plain numbers out, so it can be tested in Node.
export const MONTH = 365 / 12;
export const DEVICES = 100;
export const ROOMS = 60;
export const CANS = 6;
const HP = 745.7, GAL = 3.785411784, GALUK = 4.54609, MILE = 1.609344, FOOT = 0.3048;

/* ---------- electricity ---------- */
/** "1.5 kW", "1 hp", "60" or "60W" to watts. num reads the number part. */
export function readWatts(s, num) { const m = /^\s*([\d.,\s]+?)\s*(kw|w|watts?|hp)?\s*$/i.exec(s ?? ''); if (!m) return NaN; const n = num(m[1]), u = (m[2] ?? 'w').toLowerCase(); return n * (u === 'kw' ? 1000 : u === 'hp' ? HP : 1); }
/** Watt-hours of one appliance on an average day. on: part of the time it really runs, in percent. */
export const dayUse = a => a.watts * a.n * a.hours * (a.on / 100) * a.days / 7;
/** What a month costs. p: { price, fixed, tax, block, price2 }: units above `block` cost price2. */
export function bill(kwh, p) { const low = p.block > 0 && p.price2 > 0 ? Math.min(kwh, p.block) : kwh; return (low * p.price + (kwh - low) * p.price2 + p.fixed) * (1 + p.tax / 100); }
/** The units that a sum of money buys. */
export function buys(sum, p) { const left = sum / (1 + p.tax / 100) - p.fixed; if (left <= 0 || !p.price) return 0; const first = p.block > 0 && p.price2 > 0 ? p.block : Infinity; return left <= first * p.price ? left / p.price : first + (left - first * p.price) / p.price2; }
export function use(list, p) { const day = list.reduce((n, a) => n + dayUse(a), 0) / 1000, month = day * MONTH, cost = bill(month, p), energy = cost - p.fixed * (1 + p.tax / 100), rows = list.map(a => { const k = dayUse(a) / 1000 * MONTH; return { a, kwh: k, part: month ? k / month : 0, cost: month ? energy * k / month : 0 }; }); return { day, month, cost, rows }; }
/** Replacing one appliance: what it saves in a month, and after how many months it has paid for itself. */
export function swap(list, p, i, watts, price) { const now = use(list, p), then = use(list.map((a, k) => (k === i ? { ...a, watts } : a)), p), saves = now.cost - then.cost; return { kwh: now.month - then.month, saves, months: saves > 0 ? price / saves : null }; }

/* ---------- when the power is out ---------- */
export const GENERATORS = [1, 1.5, 2, 2.5, 3, 3.5, 5, 6.5, 7.5, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100];
export const INVERTERS = [0.5, 0.8, 1, 1.5, 2, 2.5, 3.5, 5, 7.5, 10, 15, 20, 30, 40, 50];
export const START = 3;
const PF = 0.8, INV = 0.9, size = (l, n) => l.find(x => x >= n - 1e-9) ?? Math.ceil(n);
/** What must run while the power is out for `out` hours a day. top: everything on, with the largest motor starting. */
export function load(list, out) { const l = list.filter(a => a.backup), all = l.reduce((n, a) => n + a.watts * a.n, 0), jolt = Math.max(0, ...l.map(a => (a.motor ? a.watts * (START - 1) : 0))), wh = l.reduce((n, a) => n + a.watts * a.n * Math.min(a.hours, out) * (a.on / 100) * a.days / 7, 0); return { count: l.length, all, top: all + jolt, wh, mean: out ? wh / out : 0 }; }
/** Rough litres an hour: a part for turning at all, and a part for the load. */
export const burns = (kva, watts, fuel) => (fuel === 'diesel' ? 0.08 * kva * PF + 0.27 * watts / 1000 : 0.12 * kva * PF + 0.49 * watts / 1000);
/** o: { out, own, fuel, litres, price, service } */
export function generator(l, o) { const need = Math.max(l.all / 0.8, l.top) / 1000 / PF, kva = size(GENERATORS, need), used = o.own || kva, hour = o.litres || burns(used, l.mean, o.fuel), litres = hour * o.out * MONTH, cost = litres * o.price + o.service, kwh = l.wh * MONTH / 1000; return { need, kva, small: !!o.own && o.own * PF * 1000 < l.top, hour, litres, cost, kwh, each: kwh ? cost / kwh : 0 }; }
export const DEPTH = { lead: 0.5, lithium: 0.8 };
/** o: { volts, unit, ah, kind, have, sun, panel, cover, day (Wh of everything) } */
export function inverter(l, o) {
  const need = Math.max(l.all * 1.25, l.top / 2) / PF / 1000, kva = size(INVERTERS, need), depth = DEPTH[o.kind], store = l.wh / INV, ah = store / depth / o.volts, row = o.volts / o.unit, fits = Number.isInteger(row), sets = Math.max(1, Math.ceil(ah / o.ah - 1e-9)), count = fits ? row * sets : 0, hours = n => (l.mean ? n * o.unit * o.ah * depth * INV / l.mean : 0), solar = (o.cover === 'all' ? Math.max(o.day, l.wh) : l.wh) / (INV * 0.85 * 0.8), watts = o.sun ? solar / o.sun : 0; return { need, kva, ah, fits, row, sets, count, lasts: hours(count), have: o.have ? hours(o.have) : null, odd: !!o.have && fits && o.have % row !== 0, watts, panels: o.panel ? Math.ceil(watts / o.panel - 1e-9) : 0, charge: l.wh / INV / 0.85 / 1000 * MONTH };
}

/* ---------- paint ---------- */
export const UNITS = ['m', 'ftl', 'ftg'];
export const SIZES = { m: { door: 1.6, window: 1.5, cover: 10 }, ftl: { door: 17, window: 16, cover: 10 }, ftg: { door: 17, window: 16, cover: 375 } };
export const toUnit = (n, from, to) => { const a = from === 'm', b = to === 'm'; return a === b ? n : Math.round(n * (a ? 1 / FOOT : FOOT) * 100) / 100; };
/** Without a width it is one wall. */
export function area(r, o) { const holes = r.doors * o.door + r.windows * o.window, walls = r.walls ? Math.max(0, (r.w ? 2 * (r.l + r.w) : r.l) * r.h - holes) : 0; return { walls, ceiling: r.ceiling ? r.l * r.w : 0 }; }
/** How much paint, in litres (US gallons for ftg). o: { unit, door, window, cover, coats, spare } */
export function paint(rooms, o) { const list = rooms.map(r => ({ r, ...area(r, o) })), sum = k => list.reduce((n, x) => n + x[k], 0), liquid = a => a * (o.unit === 'ftl' ? FOOT * FOOT : 1) * o.coats / o.cover * (1 + o.spare / 100); return { list, walls: sum('walls'), ceiling: sum('ceiling'), wallPaint: liquid(sum('walls')), ceilingPaint: liquid(sum('ceiling')) }; }
/** The cheapest cans that hold at least `need`; without prices, the least left over. cans: [{ size, price }]. Returns { counts, holds, cost } or null. */
export function cans(need, list) {
  const l = list.map((c, i) => ({ ...c, i })).filter(c => c.size > 0); if (!l.length || !(need > 0)) return null; const priced = l.every(c => c.price > 0), big = [...l].sort((a, b) => a.price / a.size - b.price / b.size || b.size - a.size)[0], counts = list.map(() => 0); let rest = need; const top = Math.max(...l.map(c => c.size)) * 12; if (rest > top * 2) { const n = Math.floor((rest - top) / big.size); counts[big.i] += n; rest -= n * big.size; }
  const grain = Math.max(0.01, rest / 20000), N = Math.ceil(rest / grain - 1e-9), w = l.map(c => Math.max(1, Math.floor(c.size / grain + 1e-9))), cost = c => (priced ? c.price : c.size + 1e-6), best = new Float64Array(N + 1), from = new Int32Array(N + 1), over = new Float64Array(N + 1); for (let i = 1; i <= N; i++) { best[i] = Infinity; for (let k = 0; k < l.length; k++) { const j = Math.max(0, i - w[k]), v = best[j] + cost(l[k]), o = over[j] + l[k].size; if (v < best[i] - 1e-9 || (Math.abs(v - best[i]) <= 1e-9 && o < over[i])) { best[i] = v; over[i] = o; from[i] = k; } } } for (let i = N; i > 0; i = Math.max(0, i - w[from[i]])) counts[l[from[i]].i]++; return { counts, holds: counts.reduce((n, k, i) => n + (k ? k * list[i].size : 0), 0), cost: priced ? counts.reduce((n, k, i) => n + (k ? k * list[i].price : 0), 0) : null };
}

/* ---------- journeys ---------- */
export const USES = ['l100', 'kml', 'mpgus', 'mpguk', 'kwh', 'mikwh'];
export const electric = u => u === 'kwh' || u === 'mikwh';
/** Fuel use in any unit to litres (or kWh) for 100 km, and back. */
export const per100 = (n, u) => ({ l100: n, kwh: n, kml: 100 / n, mpgus: 100 * GAL / (n * MILE), mpguk: 100 * GALUK / (n * MILE), mikwh: 100 / (n * MILE) })[u];
export const VOLUME = { l: 1, us: GAL, uk: GALUK };
/** o: { far, miles, back, use, unit, more, price, per, other, wear, people, fare, times, tank } */
export function trip(o) { const one = o.far * (o.miles ? MILE : 1), km = one * (o.back ? 2 : 1), ev = electric(o.unit), v = ev ? 1 : VOLUME[o.per], fuel = km / 100 * per100(o.use, o.unit) * (1 + o.more / 100), fuelCost = fuel / v * o.price, far = o.far * (o.back ? 2 : 1), wear = far * o.wear, cost = fuelCost + o.other + wear, people = Math.max(1, o.people), fare = o.fare ? o.fare * people * (o.back ? 2 : 1) : 0, tank = o.tank * v; return { far, km, fuel, amount: fuel / v, fuelCost, wear, cost, each: cost / people, unitCost: far ? cost / far : 0, fare, month: o.times ? cost * o.times * 52 / 12 : 0, fareMonth: o.times ? fare * o.times * 52 / 12 : 0, range: tank ? tank / (per100(o.use, o.unit) * (1 + o.more / 100)) * 100 / (o.miles ? MILE : 1) : 0, fills: tank ? fuel / tank : 0 }; }

/* ---------- what is kept ---------- */
export const CHOICES = { 'gen.fuel': ['petrol', 'diesel'], 'bat.kind': ['lead', 'lithium'], 'bat.volts': ['12', '24', '48'], 'bat.unit': ['12', '24', '48'], 'bat.cover': ['backup', 'all'], 'bat.sunny': ['no', 'yes'], 'paint.unit': UNITS, 'trip.miles': ['km', 'mi'], 'trip.unit': USES, 'trip.per': ['l', 'us', 'uk'], 'trip.way': ['one', 'back'] };
export const newDevice = (id, more = {}) => ({ id, name: '', watts: 0, n: 1, hours: 1, days: 7, on: 100, motor: false, backup: false, ...more });
export const newRoom = (id, more = {}) => ({ id, name: '', l: 0, w: 0, h: 0, doors: 1, windows: 1, walls: true, ceiling: false, ...more });
export const newDoc = (currency = 'USD', units = 'm') => { const imperial = units === 'ftg', s = SIZES[units]; return { id: 'home', changed: 0, currency, devices: [], rooms: [], cans: units === 'ftg' ? [{ size: '1', price: '' }, { size: '5', price: '' }] : [{ size: '4', price: '' }, { size: '20', price: '' }],
  power: { price: '', fixed: '', tax: '', block: '', price2: '', spend: '', read1: '', read2: '', days: '30' }, swap: { who: '', watts: '', price: '' }, out: { hours: '6' }, gen: { own: '', fuel: 'petrol', litres: '', price: '', service: '' }, bat: { kind: 'lead', volts: '24', unit: '12', ah: '200', have: '', sunny: 'no', sun: '5', panel: '400', cover: 'backup', buy: '' }, paint: { unit: units, coats: '2', cover: String(s.cover), spare: '10', door: String(s.door), window: String(s.window) }, trip: { far: '', miles: imperial ? 'mi' : 'km', way: 'back', use: '', unit: units === 'ftg' ? 'mpgus' : 'l100', price: '', per: units === 'ftg' ? 'us' : 'l', more: '', other: '', wear: '', people: '1', times: '', fare: '', tank: '', went: '', filled: '' } }; };
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, lo, hi, or) => (typeof v === 'number' && v >= lo && v <= hi ? v : or);
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.currency !== 'string' || !/^[A-Z]{3}$/.test(d.currency)) return null; const e = newDoc(d.currency, UNITS.includes(d.paint?.unit) ? d.paint.unit : 'm'), ids = new Set(), items = (v, n) => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object' && typeof x.id === 'string' && x.id && !ids.has(x.id) && ids.add(x.id)).slice(0, n) : []); e.changed = num(d.changed, 0, 1e15, 0); for (const [g, o] of Object.entries(e)) if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) { const v = d[g]?.[k], c = CHOICES[`${g}.${k}`]; if (typeof v === 'string' && (!c || c.includes(v))) o[k] = v.slice(0, 60); }
  e.devices = items(d.devices, DEVICES).map(a => newDevice(a.id.slice(0, 60), { name: str(a.name, 60), watts: num(a.watts, 0, 1e6, 0), n: num(a.n, 1, 1000, 1), hours: num(a.hours, 0, 24, 1), days: num(a.days, 0, 7, 7), on: num(a.on, 1, 100, 100), motor: !!a.motor, backup: !!a.backup })); e.rooms = items(d.rooms, ROOMS).map(r => newRoom(r.id.slice(0, 60), { name: str(r.name, 60), l: num(r.l, 0, 1000, 0), w: num(r.w, 0, 1000, 0), h: num(r.h, 0, 1000, 0), doors: num(r.doors, 0, 100, 1), windows: num(r.windows, 0, 100, 1), walls: r.walls !== false, ceiling: !!r.ceiling })); if (Array.isArray(d.cans)) e.cans = d.cans.filter(c => c && typeof c === 'object').slice(0, CANS).map(c => ({ size: str(c.size, 20), price: str(c.price, 30) })); return e;
}
export const readBackup = o => (o?.app === 'home-fuel-calculator' ? clean(o.doc) : null);
