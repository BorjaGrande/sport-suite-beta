export const VERSION = '0.1.0-alpha.2';
export const SCHEMA_VERSION = 1;
export const uuid = () => crypto.randomUUID();
export const isUUID = (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
export function isCivilDate(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith('0000'))
    return false; const d = new Date(s + 'T12:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s; }
export function todayInZone(zone, now = new Date()) { const p = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now); const part = (t) => p.find(x => x.type === t)?.value; return `${part('year')}-${part('month')}-${part('day')}`; }
export function addDays(s, n) { if (!isCivilDate(s) || !Number.isInteger(n))
    throw Error('Fecha inválida'); const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export function weekOf(s) { if (!isCivilDate(s))
    throw Error('Fecha inválida'); const d = new Date(s + 'T12:00:00Z'); const monday = addDays(s, -((d.getUTCDay() + 6) % 7)); const thursday = addDays(monday, 3); const year = Number(thursday.slice(0, 4)); const jan4Date = `${String(year).padStart(4, '0')}-01-04`; const jan4 = new Date(jan4Date + 'T12:00:00Z'); const first = addDays(jan4Date, -((jan4.getUTCDay() + 6) % 7)); return { start: monday, end: addDays(monday, 6), year, week: 1 + Math.round((Date.parse(monday) - Date.parse(first)) / 604800000) }; }
export function monthDays(s) { if (!isCivilDate(s))
    throw Error('Fecha inválida'); const first = s.slice(0, 7) + '-01'; const start = weekOf(first).start; const d = new Date(first + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1); const last = addDays(d.toISOString().slice(0, 10), -1); const end = weekOf(last).end; const result = []; for (let day = start; day <= end; day = addDays(day, 1))
    result.push(day); return result; }
export function moveMonth(s, n) { if (!isCivilDate(s) || !Number.isInteger(n))
    throw Error('Fecha inválida'); const d = new Date(s.slice(0, 7) + '-01T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); const first = d.toISOString().slice(0, 10); const last = new Date(d); last.setUTCMonth(last.getUTCMonth() + 1); last.setUTCDate(0); return first.slice(0, 8) + String(Math.min(Number(s.slice(8)), last.getUTCDate())).padStart(2, '0'); }
