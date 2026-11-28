// packages/core/model.js
const VERSION = '0.1.0-alpha.2';
const SCHEMA_VERSION = 1;
const uuid = () => crypto.randomUUID();
const isUUID = (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
function isCivilDate(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith('0000'))
    return false; const d = new Date(s + 'T12:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s; }
function todayInZone(zone, now = new Date()) { const p = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now); const part = (t) => p.find(x => x.type === t)?.value; return `${part('year')}-${part('month')}-${part('day')}`; }
function addDays(s, n) { if (!isCivilDate(s) || !Number.isInteger(n))
    throw Error('Fecha inválida'); const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function weekOf(s) { if (!isCivilDate(s))
    throw Error('Fecha inválida'); const d = new Date(s + 'T12:00:00Z'); const monday = addDays(s, -((d.getUTCDay() + 6) % 7)); const thursday = addDays(monday, 3); const year = Number(thursday.slice(0, 4)); const jan4Date = `${String(year).padStart(4, '0')}-01-04`; const jan4 = new Date(jan4Date + 'T12:00:00Z'); const first = addDays(jan4Date, -((jan4.getUTCDay() + 6) % 7)); return { start: monday, end: addDays(monday, 6), year, week: 1 + Math.round((Date.parse(monday) - Date.parse(first)) / 604800000) }; }
function monthDays(s) { if (!isCivilDate(s))
    throw Error('Fecha inválida'); const first = s.slice(0, 7) + '-01'; const start = weekOf(first).start; const d = new Date(first + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1); const last = addDays(d.toISOString().slice(0, 10), -1); const end = weekOf(last).end; const result = []; for (let day = start; day <= end; day = addDays(day, 1))
    result.push(day); return result; }
function moveMonth(s, n) { if (!isCivilDate(s) || !Number.isInteger(n))
    throw Error('Fecha inválida'); const d = new Date(s.slice(0, 7) + '-01T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); const first = d.toISOString().slice(0, 10); const last = new Date(d); last.setUTCMonth(last.getUTCMonth() + 1); last.setUTCDate(0); return first.slice(0, 8) + String(Math.min(Number(s.slice(8)), last.getUTCDate())).padStart(2, '0'); }

// packages/sports/profiles.js

const PROFILES = { crossfit: { code: 'crossfit', label: 'CrossFit', version: 1, allowedBlockTypes: ['mobility', 'warmup', 'strength', 'skill', 'wod', 'accessory', 'conditioning', 'cooldown', 'other'], description: 'Fuerza, habilidades y WOD con cronómetro opcional.' }, rugby: { code: 'rugby', label: 'Rugby', version: 1, allowedBlockTypes: ['mobility', 'warmup', 'strength', 'power', 'conditioning', 'technical', 'tactical', 'contact', 'recovery', 'cooldown', 'other'], description: 'Preparación física, técnica, táctica y recuperación sin WOD obligatorio.' } };
const BLOCK_LABELS = { mobility: 'Movilidad', warmup: 'Calentamiento', strength: 'Fuerza', skill: 'Habilidad', wod: 'WOD', accessory: 'Accesorios', power: 'Potencia', conditioning: 'Acondicionamiento', technical: 'Técnica', tactical: 'Táctica', contact: 'Contacto', recovery: 'Recuperación', cooldown: 'Vuelta a la calma', other: 'Otro' };
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
function validateTimer(t) { if (!t || typeof t !== 'object')
    return ['Cronómetro inválido']; let ok = false; switch (t.mode) {
    case 'amrap':
        ok = integer(t.duration_s, 60, 10800);
        break;
    case 'fortime':
        ok = integer(t.cap_s, 0, 3600) && (t.target_rounds === undefined || integer(t.target_rounds, 1, 100));
        break;
    case 'emom':
        ok = integer(t.intervals, 1, 120) && integer(t.interval_s, 10, 600);
        break;
    case 'tabata':
        ok = integer(t.blocks, 1, 6) && integer(t.rounds_per_block, 1, 60) && t.blocks * t.rounds_per_block <= 60 && integer(t.work_s, 5, 600) && integer(t.rest_s, 5, 600) && integer(t.between_blocks_s, 0, 600);
        break;
} return ok && ((timerDuration(t) ?? 0) <= 43200) ? [] : ['Configuración del cronómetro fuera de rango o duración superior a 12 h']; }
function timerDuration(t) { switch (t.mode) {
    case 'amrap': return t.duration_s;
    case 'fortime': return t.cap_s || null;
    case 'emom': return t.intervals * t.interval_s;
    case 'tabata': return t.blocks * t.rounds_per_block * (t.work_s + t.rest_s) + (t.blocks - 1) * t.between_blocks_s;
} }
const units = ['reps', 'sets', 'm', 's', 'kg', 'percent_1rm', 'rpe', 'W', 's/km', 's/100m'];
function validateBlocks(sport, blocks) { const p = PROFILES[sport]; if (!p)
    return ['Perfil no soportado']; if (!Array.isArray(blocks) || blocks.length > 50)
    return ['Máximo 50 bloques']; const errs = []; const ids = new Set(); const id = (v) => { if (!isUUID(v) || ids.has(v))
    errs.push('ID de bloque/actividad inválido o repetido'); ids.add(v); }; blocks.forEach((b, i) => { if (!b || typeof b !== 'object') {
    errs.push('Bloque inválido');
    return;
} id(b.id); if (b.position !== i || b.profile_version !== 1 || !p.allowedBlockTypes.includes(b.type))
    errs.push(`Bloque ${i + 1}: tipo, orden o perfil inválido`); if (b.duration_s !== null && !integer(b.duration_s, 0, 86400))
    errs.push('Duración inválida'); if (b.timer) {
    if (sport !== 'crossfit' || b.type !== 'wod')
        errs.push('Cronómetro sólo admitido en WOD CrossFit');
    errs.push(...validateTimer(b.timer));
} if (!Array.isArray(b.activities) || b.activities.length > 100) {
    errs.push('Máximo 100 actividades');
    return;
} b.activities.forEach((a, j) => { if (!a || typeof a !== 'object') {
    errs.push('Actividad inválida');
    return;
} id(a.id); if (a.position !== j || typeof a.name !== 'string' || !a.name.trim() || a.name.length > 140)
    errs.push('Actividad: nombre u orden inválido'); if (a.notes !== undefined && (typeof a.notes !== 'string' || a.notes.length > 2000))
    errs.push('Notas inválidas'); if (a.rest_s !== undefined && !integer(a.rest_s, 0, 86400))
    errs.push('Descanso inválido'); if (!Array.isArray(a.quantities) || a.quantities.length > 20) {
    errs.push('Cantidades inválidas');
    return;
} for (const q of a.quantities) {
    if (!q || !units.includes(q.unit) || !Number.isFinite(q.value) || q.value < 0 || (['reps', 'sets'].includes(q.unit) && !Number.isInteger(q.value)) || (q.unit === 'rpe' && (q.value < 1 || q.value > 10)))
        errs.push('Cantidad o unidad inválida');
} }); }); return errs; }
function demoBlocks(sport) { const b = (position, type, duration_s, name, quantities = []) => ({ id: uuid(), position, type, duration_s, profile_version: 1, activities: [{ id: uuid(), position: 0, name, quantities }] }); if (sport === 'crossfit') {
    const wod = b(2, 'wod', 480, 'Air squat', [{ value: 6, unit: 'reps' }]);
    wod.timer = { mode: 'amrap', duration_s: 480 };
    wod.activities.push({ id: uuid(), position: 1, name: 'Sit-up', quantities: [{ value: 8, unit: 'reps' }] });
    return [b(0, 'warmup', 300, 'Movilidad dinámica'), b(1, 'strength', null, 'Sentadilla', [{ value: 3, unit: 'sets' }, { value: 5, unit: 'reps' }]), wod];
} return [b(0, 'warmup', 300, 'Activación dinámica'), b(1, 'power', null, 'Aceleración', [{ value: 4, unit: 'sets' }, { value: 10, unit: 'm' }]), b(2, 'technical', 600, 'Técnica colectiva'), b(3, 'cooldown', 300, 'Vuelta a la calma')]; }

// packages/core/domain.js


function createDraft(input, org, program, now = new Date()) { if (program.archived || org.kind !== 'demo' || org.data_class !== 'synthetic' || org.id !== org.tenant_id || !isUUID(org.id) || input.tenant_id !== org.id || program.tenant_id !== org.id || input.program_id !== program.id || !isUUID(program.id))
    throw Error('Organización o programa incompatible'); if (!isCivilDate(input.local_date) || typeof input.title !== 'string' || !input.title.trim() || input.title.length > 140 || typeof input.objective !== 'string' || input.objective.length > 2000)
    throw Error('Fecha, título u objetivo inválidos'); const errors = validateBlocks(program.sport_code, input.blocks); if (errors.length)
    throw Error(errors.join('; ')); const id = uuid(), rev = uuid(), ts = now.toISOString(); return { session: { id, tenant_id: org.id, program_id: program.id, local_date: input.local_date, current_revision_id: rev, status: 'draft' }, revision: { id: rev, tenant_id: org.id, session_id: id, number: 1, title: input.title.trim(), objective: input.objective, sport_code: program.sport_code, state: 'draft', local_date: input.local_date, program_id: program.id, program_name: program.name, created_at: ts, reason: 'Creación inicial', blocks: structuredClone(input.blocks) }, event: { event_id: uuid(), schema_version: 1, tenant_id: org.id, aggregate_type: 'session', aggregate_id: id, aggregate_version: 1, event_type: 'session.created', occurred_at: ts, recorded_at: ts, source: 'planner', data_class: 'synthetic', payload: { revision_id: rev } } }; }
function reviseSession(input, org, program, current, previous, expected, action, reason, now = new Date()) {
    if (current.current_revision_id !== expected || previous.id !== expected || previous.session_id !== current.id || previous.tenant_id !== org.id || current.tenant_id !== org.id)
        throw Error('La sesión ha cambiado. Recarga antes de editar.');
    if (!reason.trim() || reason.length > 300)
        throw Error('Introduce un motivo (máximo 300 caracteres).');
    if (current.status === 'archived' && action !== 'restored')
        throw Error('Restaura la sesión archivada antes de editar.');
    if (action === 'published' && !input.blocks.length)
        throw Error('Añade al menos un bloque antes de publicar.');
    if (action === 'published' && input.blocks.some(b => !b.activities.length))
        throw Error('Todos los bloques publicados deben tener actividades.');
    if (action === 'archived' && current.status === 'archived')
        throw Error('Sesión ya archivada.');
    const d = createDraft(input, org, action === 'archived' ? { ...program, archived: false } : program, now);
    if (previous.sport_code !== program.sport_code)
        throw Error('No se puede cambiar de disciplina en una sesión existente. Crea una nueva.');
    const state = action === 'published' ? 'published' : action === 'archived' ? 'archived' : 'draft';
    const session = { ...current, program_id: program.id, local_date: input.local_date, current_revision_id: d.revision.id, status: state };
    const revision = { ...d.revision, session_id: current.id, number: previous.number + 1, state, reason: reason.trim() };
    const event = { ...d.event, aggregate_id: current.id, aggregate_version: revision.number, event_type: `session.${action}` };
    return { session, revision, event };
}
function changeProgram(org, input, previous, hasSessions = false, now = new Date()) {
    if (org.kind !== 'demo' || org.data_class !== 'synthetic' || org.id !== org.tenant_id || !isUUID(org.id) || previous && previous.tenant_id !== org.id)
        throw Error('Organización incompatible');
    if (!input.name.trim() || input.name.length > 140 || input.objective.length > 2000 || !['crossfit', 'rugby'].includes(input.sport_code))
        throw Error('Nombre, objetivo o deporte inválido');
    if (previous && hasSessions && previous.sport_code !== input.sport_code)
        throw Error('No se puede cambiar el deporte de un programa con sesiones.');
    const program = { id: previous?.id ?? uuid(), tenant_id: org.id, name: input.name.trim(), sport_code: input.sport_code, objective: input.objective, archived: !!input.archived, version: (previous?.version ?? (previous ? 1 : 0)) + 1 };
    const ts = now.toISOString();
    const type = !previous ? 'program.created' : program.archived && !previous.archived ? 'program.archived' : !program.archived && previous.archived ? 'program.restored' : 'program.updated';
    const event = { event_id: uuid(), schema_version: 1, tenant_id: org.id, aggregate_type: 'program', aggregate_id: program.id, aggregate_version: program.version, event_type: type, occurred_at: ts, recorded_at: ts, source: 'planner', data_class: 'synthetic', payload: {} };
    return { program, event };
}

// modules/planner/repository.js


const DB_NAME = 'sport-suite-planner-v1';
const STORES = ['organizations', 'programs', 'sessions', 'revisions', 'templates', 'events', 'settings'];
const req = (r) => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error ?? Error('Error de lectura IndexedDB')); });
const done = (tx) => new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error ?? Error('Transacción cancelada')); tx.onerror = () => { }; });
async function transact(db, stores, mode, fn) { const tx = db.transaction(stores, mode); const committed = done(tx); void committed.catch(() => { }); try {
    const result = await fn(tx);
    await committed;
    return result;
}
catch (e) {
    try {
        tx.abort();
    }
    catch { }
    await committed.catch(() => { });
    throw e;
} }
async function openRepository(name = DB_NAME) {
    const db = await new Promise((resolve, reject) => { const r = indexedDB.open(name, SCHEMA_VERSION); let blocked = false; r.onblocked = () => { blocked = true; reject(Error('Cierra otras pestañas de Planner y vuelve a abrir.')); }; r.onupgradeneeded = () => { const d = r.result; for (const s of STORES)
        if (!d.objectStoreNames.contains(s)) {
            const store = d.createObjectStore(s, { keyPath: s === 'events' ? 'event_id' : 'id' });
            if (s !== 'settings' && s !== 'organizations')
                store.createIndex('tenant_id', 'tenant_id');
        } }; r.onsuccess = () => { if (blocked)
        r.result.close();
    else
        resolve(r.result); }; r.onerror = () => reject(r.error ?? Error('No se puede abrir IndexedDB')); });
    db.onversionchange = () => db.close();
    const all = (tx, s) => req(tx.objectStore(s).getAll());
    return { async initialize() { await transact(db, ['settings', 'organizations', 'programs'], 'readwrite', async (tx) => { const settings = tx.objectStore('settings'); if (await req(settings.get('initialized')))
            return; const id = uuid(); const org = { id, tenant_id: id, name: 'Organización de prueba', kind: 'demo', timezone: 'Europe/Madrid', data_class: 'synthetic' }; const programs = [{ id: uuid(), tenant_id: id, name: 'CrossFit · Demo', sport_code: 'crossfit', objective: 'Validación sintética' }, { id: uuid(), tenant_id: id, name: 'Rugby · Demo', sport_code: 'rugby', objective: 'Validación sintética' }]; tx.objectStore('organizations').add(org); for (const p of programs)
            tx.objectStore('programs').add(p); settings.add({ id: 'initialized', schema_version: 1 }); }); }, async snapshot(tenantId) { return transact(db, ['organizations', 'programs', 'sessions', 'revisions', 'events'], 'readonly', async (tx) => { const [organizations, programs, sessions, revisions, events] = await Promise.all([all(tx, 'organizations'), all(tx, 'programs'), all(tx, 'sessions'), all(tx, 'revisions'), all(tx, 'events')]); const scoped = (xs) => tenantId ? xs.filter(x => x.tenant_id === tenantId) : xs; return { organizations: scoped(organizations), programs: scoped(programs), sessions: scoped(sessions), revisions: scoped(revisions), events: scoped(events) }; }); }, async create(input) { return transact(db, ['organizations', 'programs', 'sessions', 'revisions', 'events'], 'readwrite', async (tx) => { const [org, program] = await Promise.all([req(tx.objectStore('organizations').get(input.tenant_id)), req(tx.objectStore('programs').get(input.program_id))]); if (!org || !program)
            throw Error('No existe la organización o programa'); if (await req(tx.objectStore('sessions').count()) >= 1000)
            throw Error('Límite local de 1000 sesiones alcanzado'); const d = createDraft(input, org, program); tx.objectStore('sessions').add(d.session); tx.objectStore('revisions').add(d.revision); tx.objectStore('events').add(d.event); return d.session; }); }, async revise(input, id, expected, action, reason) { return transact(db, ['organizations', 'programs', 'sessions', 'revisions', 'events'], 'readwrite', async (tx) => { const [org, program, current] = await Promise.all([req(tx.objectStore('organizations').get(input.tenant_id)), req(tx.objectStore('programs').get(input.program_id)), req(tx.objectStore('sessions').get(id))]); if (!org || !program || !current)
            throw Error('Referencia no encontrada'); const previous = await req(tx.objectStore('revisions').get(current.current_revision_id)); if (!previous)
            throw Error('Revisión no encontrada'); const d = reviseSession(input, org, program, current, previous, expected, action, reason); if (previous.local_date === undefined || previous.program_id === undefined) {
            const oldProgram = await req(tx.objectStore('programs').get(current.program_id));
            tx.objectStore('revisions').put({ ...previous, local_date: previous.local_date ?? current.local_date, program_id: previous.program_id ?? current.program_id, program_name: previous.program_name ?? oldProgram?.name });
        } tx.objectStore('sessions').put(d.session); tx.objectStore('revisions').add(d.revision); tx.objectStore('events').add(d.event); return d.session; }); }, async saveProgram(tenant, input, id, expected) { return transact(db, ['organizations', 'programs', 'sessions', 'events'], 'readwrite', async (tx) => { const org = await req(tx.objectStore('organizations').get(tenant)); if (!org)
            throw Error('Organización inexistente'); const previous = id ? await req(tx.objectStore('programs').get(id)) : undefined; if (id && (!previous || (previous.version ?? 1) !== expected))
            throw Error('Programa modificado. Recarga y vuelve a editar.'); const sessions = await all(tx, 'sessions'); const d = changeProgram(org, input, previous, sessions.some(s => s.program_id === id)); if (!previous && await req(tx.objectStore('programs').count()) >= 200)
            throw Error('Límite de programas alcanzado'); tx.objectStore('programs').put(d.program); tx.objectStore('events').add(d.event); return d.program; }); }, close() { db.close(); } };
}

// apps/web/main.js



const $ = (id) => document.getElementById(id);
const input = (id) => $(id), select = (id) => $(id), val = (id) => input(id).value;
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined)
    n.textContent = text; if (cls)
    n.className = cls; return n; };
const btn = (text, fn, cls) => { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', fn); return b; };
const label = (name, control) => { const l = el('label', name); l.append(control); return l; };
const option = (v, t) => { const o = el('option', t); o.value = v; return o; };
const field = (v, type = 'text', on, max) => { const i = el('input'); i.type = type; i.value = v; if (max)
    i.maxLength = max; i.addEventListener('input', () => { on(i.value); dirty = true; }); return i; };
const choose = (v, options, on) => { const s = el('select'); for (const [id, t] of options)
    s.append(option(id, t)); s.value = v; s.onchange = () => { on(s.value); dirty = true; }; return s; };
const unitLabels = { reps: 'reps', sets: 'series', m: 'm', s: 's', kg: 'kg', percent_1rm: '% 1RM', rpe: 'RPE objetivo', W: 'W', 's/km': 's/km', 's/100m': 's/100 m' };
const duration = (s) => s === null ? '' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
const fmt = (s) => new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(s + 'T12:00:00Z'));
let repo, snapshot, tenant = '', focus = '', blocks = [], editing, editingProgram, dirty = false, busy = false, previousProgram = '', restoreFrom;
const msg = (s, err = false) => { $('status').textContent = s; $('status').dataset.state = err ? 'error' : 'ok'; };
const error = (e) => e instanceof Error ? e.message : String(e);
const programBy = (id) => snapshot.programs.find(p => p.id === id);
const current = (s) => snapshot.revisions.find(r => r.id === s.current_revision_id);
const selected = () => programBy(val('program'));
const stateLabel = (s) => ({ draft: 'Borrador', published: 'Publicado localmente', archived: 'Archivado' }[s] ?? s);
const activeEditor = () => !$('session-editor').hidden || !$('program-editor').hidden;
function leave() { return !dirty || confirm('Hay cambios sin guardar. ¿Descartarlos?'); }
function closeEditors() { dirty = false; $('session-editor').hidden = true; $('program-editor').hidden = true; $('history-panel').hidden = true; editing = undefined; editingProgram = undefined; restoreFrom = undefined; }
function setOptions() { const old = val('filter'); select('filter').replaceChildren(option('', 'Todos los programas'), ...snapshot.programs.map(p => option(p.id, p.name + (p.archived ? ' (archivado)' : '')))); select('filter').value = snapshot.programs.some(p => p.id === old) ? old : ''; }
function displayBlocks(r) { const d = el('div'); for (const b of r.blocks) {
    const line = el('div', undefined, 'block');
    line.append(el('strong', BLOCK_LABELS[b.type] + (b.duration_s === null ? '' : ' · ' + duration(b.duration_s))));
    if (b.timer)
        line.append(el('p', b.timer.mode.toUpperCase() + ' · ' + (duration(timerDuration(b.timer)) || 'Sin CAP')));
    for (const a of b.activities) {
        const sets = a.quantities.find(q => q.unit === 'sets'), other = a.quantities.filter(q => q.unit !== 'sets');
        const text = sets && other.length === 1 ? `${sets.value} × ${other[0].value} ${unitLabels[other[0].unit]}` : a.quantities.map(q => `${q.value} ${unitLabels[q.unit]}`).join(' / ');
        line.append(el('p', a.name + (text ? ' · ' + text : '') + (a.rest_s !== undefined ? ' · Descanso ' + duration(a.rest_s) : '') + (a.notes ? ' · ' + a.notes : '')));
    }
    d.append(line);
} return d; }
function sessionCard(s) { const r = current(s), p = programBy(s.program_id), card = el('article', undefined, 'session'); card.append(el('span', p ? PROFILES[p.sport_code].label : 'Programa desconocido', 'sport'), el('h3', r?.title ?? 'Revisión no disponible'), el('p', (p?.name ?? '') + ' · ' + stateLabel(s.status), 'muted')); if (r?.objective)
    card.append(el('p', r.objective)); if (r) {
    const d = el('details');
    d.append(el('summary', `${r.blocks.length} bloques · revisión ${r.number}`), displayBlocks(r));
    card.append(d);
    const actions = el('div', undefined, 'toolbar');
    if (s.status !== 'archived') {
        if (!p?.archived) {
            actions.append(btn('Editar', () => openSession(s)));
            if (s.status === 'draft')
                actions.append(btn('Publicar', () => void transition(s, 'published')));
        }
        actions.append(btn('Archivar', () => void transition(s, 'archived'), 'danger'));
    }
    else if (!p?.archived)
        actions.append(btn('Restaurar', () => void transition(s, 'restored')));
    actions.append(btn('Historial', () => history(s)));
    card.append(actions);
} return card; }
function renderCalendar() { const view = val('view'); const w = weekOf(focus); const days = view === 'day' ? [focus] : view === 'month' ? monthDays(focus) : Array.from({ length: 7 }, (_, i) => addDays(w.start, i)); $('week-title').textContent = view === 'day' ? fmt(focus) : view === 'month' ? new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(focus + 'T12:00:00Z')) : `Semana ${w.week} · ${w.year}`; $('week-range').textContent = view === 'week' ? `${fmt(w.start)} – ${fmt(w.end)}` : view === 'month' ? 'Selecciona un día para consultar sus sesiones' : ''; input('focus-date').value = focus; const holder = $('week'); holder.className = 'week ' + (view === 'month' ? 'month-view' : view === 'day' ? 'day-view' : ''); holder.replaceChildren(); if (view === 'month')
    for (const s of ['L', 'M', 'X', 'J', 'V', 'S', 'D'])
        holder.append(el('span', s, 'muted session-count')); for (const day of days) {
    const col = el('section', undefined, 'day' + (day.slice(0, 7) !== focus.slice(0, 7) && view === 'month' ? ' outside' : ''));
    const button = btn(view === 'month' ? day.slice(8) : fmt(day), () => { if (view === 'month') {
        focus = day;
        select('view').value = 'day';
        renderCalendar();
    }
    else
        openSession(undefined, day); }, 'day-button');
    button.setAttribute('aria-label', view === 'month' ? fmt(day) : 'Nueva sesión ' + fmt(day));
    button.setAttribute('aria-pressed', String(day === focus));
    col.append(button);
    const sessions = snapshot.sessions.filter(s => s.local_date === day && (!val('filter') || s.program_id === val('filter')) && (input('show-archived').checked || s.status !== 'archived'));
    if (view === 'month')
        col.append(el('p', `${sessions.length} sesión${sessions.length === 1 ? '' : 'es'}`, 'session-count'));
    else {
        if (!sessions.length)
            col.append(el('p', 'Sin sesiones', 'muted empty'));
        for (const s of sessions)
            col.append(sessionCard(s));
    }
    holder.append(col);
} }
function renderPrograms() { const box = $('program-list'); box.replaceChildren(); for (const p of snapshot.programs) {
    const c = el('article', undefined, 'program-card');
    c.append(el('h3', p.name), el('p', `${PROFILES[p.sport_code].label} · ${p.archived ? 'Archivado' : 'Activo'} · ${snapshot.sessions.filter(s => s.program_id === p.id).length} sesiones`, 'muted'), el('p', p.objective));
    const actions = el('div', undefined, 'toolbar');
    actions.append(btn('Editar programa', () => openProgram(p)), btn(p.archived ? 'Reactivar programa' : 'Archivar programa', () => void archiveProgram(p), p.archived ? '' : 'danger'));
    c.append(actions);
    box.append(c);
} }
function render() { setOptions(); renderCalendar(); renderPrograms(); $('program-count').textContent = String(snapshot.programs.filter(p => !p.archived).length); $('session-count').textContent = String(snapshot.sessions.filter(s => s.status === 'draft').length); $('event-count').textContent = String(snapshot.events.length); }
async function refresh() { snapshot = await repo.snapshot(tenant); render(); }
function showSection(programs) { if (!snapshot || busy || !leave())
    return; closeEditors(); $('calendar-panel').hidden = programs; $('programs-panel').hidden = !programs; $('tab-calendar').className = programs ? '' : 'primary'; $('tab-programs').className = programs ? 'primary' : ''; }
function openProgram(p) { if (!snapshot || busy || !leave())
    return; closeEditors(); editingProgram = p; $('program-editor').hidden = false; $('program-heading').textContent = p ? 'Editar programa' : 'Nuevo programa'; input('program-name').value = p?.name ?? ''; select('sport').value = p?.sport_code ?? 'crossfit'; select('sport').disabled = !!p && snapshot.sessions.some(s => s.program_id === p.id); input('program-objective').value = p?.objective ?? ''; $('program-editor').scrollIntoView({ block: 'start' }); }
async function write(fn, success, close = true) { if (busy)
    return; busy = true; const buttons = Array.from(document.querySelectorAll('button,input,select,textarea')); const old = buttons.map(b => b.disabled); buttons.forEach(b => b.disabled = true); msg('Guardando…'); $('editor-error').textContent = ''; try {
    await fn();
    if (close)
        closeEditors();
    try {
        await refresh();
        msg(success);
    }
    catch (e) {
        msg('Guardado confirmado; recarga para actualizar la vista. ' + error(e), true);
    }
}
catch (e) {
    msg(error(e), true);
    $('editor-error').textContent = error(e);
}
finally {
    busy = false;
    buttons.forEach((b, i) => b.disabled = old[i] ?? false);
} }
$('program-form').addEventListener('submit', e => { e.preventDefault(); const p = editingProgram; void write(() => repo.saveProgram(tenant, { name: val('program-name'), sport_code: val('sport'), objective: val('program-objective'), archived: p?.archived }, p?.id, p ? (p.version ?? 1) : undefined), 'Programa guardado y evento registrado.'); });
async function archiveProgram(p) { if (busy || !leave() || !confirm(p.archived ? '¿Reactivar programa?' : '¿Archivar programa? Se mantienen todas sus sesiones y revisiones.'))
    return; await write(() => repo.saveProgram(tenant, { ...p, archived: !p.archived }, p.id, p.version ?? 1), 'Programa actualizado.'); }
function updateProfile() { $('profile-description').textContent = selected() ? PROFILES[selected().sport_code].description : ''; }
function openSession(s, day = focus, from) { if (!snapshot || busy || !leave())
    return; closeEditors(); const r = from ?? (s ? current(s) : undefined); const candidates = snapshot.programs.filter(p => !p.archived && (!s || p.sport_code === current(s)?.sport_code)); if (!candidates.length) {
    msg('Crea o reactiva un programa compatible antes de editar.', true);
    return;
} editing = s; restoreFrom = from; $('session-editor').hidden = false; $('editor-heading').textContent = from ? 'Restaurar revisión como borrador' : s ? 'Editar sesión' : 'Nueva sesión'; $('edit-state').textContent = s ? `Revisión actual ${current(s)?.number ?? '?'}` : 'Sin guardar'; select('program').replaceChildren(...candidates.map(p => option(p.id, p.name))); select('program').value = candidates.some(p => p.id === (r?.program_id ?? s?.program_id)) ? (r?.program_id ?? s?.program_id) : candidates.some(p => p.id === val('filter')) ? val('filter') : candidates[0].id; previousProgram = val('program'); input('date').value = r?.local_date ?? s?.local_date ?? day; input('title').value = r?.title ?? ''; input('objective').value = r?.objective ?? ''; input('reason').value = from ? `Restaurar revisión ${from.number}` : ''; input('reason').required = !!s; blocks = structuredClone(r?.blocks ?? []); updateProfile(); renderBlocks(); $('editor-error').textContent = ''; $('session-editor').scrollIntoView({ block: 'start' }); dirty = false; }
function reindex() { blocks.forEach((b, i) => { b.position = i; b.activities.forEach((a, j) => a.position = j); }); }
function move(a, i, n) { if (i + n < 0 || i + n >= a.length)
    return; [a[i], a[i + n]] = [a[i + n], a[i]]; dirty = true; reindex(); renderBlocks(); }
function structural(fn) { fn(); dirty = true; reindex(); renderBlocks(); }
const numberField = (value, on) => { const n = field(value === undefined ? '' : String(value), 'number', s => on(s === '' ? undefined : Number(s))); n.step = 'any'; n.min = '0'; return n; };
function makeTimer(mode) { switch (mode) {
    case 'amrap': return { mode, duration_s: 480 };
    case 'fortime': return { mode, cap_s: 0 };
    case 'emom': return { mode, intervals: 8, interval_s: 60 };
    case 'tabata': return { mode, blocks: 1, rounds_per_block: 8, work_s: 20, rest_s: 10, between_blocks_s: 0 };
} }
function renderTimer(b, box) { const modes = [['', 'Sin cronómetro'], ['amrap', 'AMRAP'], ['fortime', 'FOR TIME'], ['emom', 'EMOM'], ['tabata', 'TABATA']]; box.append(label('Formato', choose(b.timer?.mode ?? '', modes, v => structural(() => { b.timer = makeTimer(v); })))); if (!b.timer)
    return; const t = b.timer; const keys = { duration_s: 'Duración (s)', cap_s: 'CAP (s, 0 = sin límite)', target_rounds: 'Rondas objetivo (opcional)', intervals: 'Intervalos', interval_s: 'Intervalo (s)', blocks: 'Bloques', rounds_per_block: 'Rondas por bloque', work_s: 'Trabajo (s)', rest_s: 'Descanso (s)', between_blocks_s: 'Pausa entre bloques (s)' }; const row = el('div', undefined, 'field-row'); for (const key of [...Object.keys(t).filter(k => k !== 'mode'), ...(t.mode === 'fortime' && !('target_rounds' in t) ? ['target_rounds'] : [])]) {
    const raw = t;
    row.append(label(keys[key] ?? key, numberField(raw[key], v => { if (key === 'target_rounds' && v === undefined)
        delete raw[key];
    else
        raw[key] = v ?? NaN; })));
} box.append(row); }
function renderBlocks() { const box = $('blocks'); box.replaceChildren(); const p = selected(); if (!p)
    return; for (const [i, b] of blocks.entries()) {
    const c = el('section', undefined, 'block-editor');
    const head = el('div', undefined, 'toolbar');
    head.append(el('strong', `Bloque ${i + 1}`), btn('↑', () => move(blocks, i, -1)), btn('↓', () => move(blocks, i, 1)), btn('Eliminar bloque', () => { if (confirm('¿Eliminar este bloque del borrador?'))
        structural(() => blocks.splice(i, 1)); }, 'danger'));
    c.append(head, label('Tipo', choose(b.type, PROFILES[p.sport_code].allowedBlockTypes.map(t => [t, BLOCK_LABELS[t]]), v => { if (b.timer && v !== 'wod' && !confirm('Cambiar el tipo eliminará la configuración del cronómetro. ¿Continuar?')) {
        renderBlocks();
        return;
    } structural(() => { b.type = v; if (v !== 'wod')
        delete b.timer; }); })), label('Duración (s, opcional)', numberField(b.duration_s ?? undefined, v => b.duration_s = v ?? null)));
    if (b.type === 'wod' && p.sport_code === 'crossfit')
        renderTimer(b, c);
    for (const [j, a] of b.activities.entries()) {
        const item = el('section', undefined, 'activity-editor');
        const tools = el('div', undefined, 'toolbar');
        tools.append(el('strong', `Ejercicio ${j + 1}`), btn('↑', () => move(b.activities, j, -1)), btn('↓', () => move(b.activities, j, 1)), btn('Eliminar ejercicio', () => structural(() => b.activities.splice(j, 1)), 'danger'));
        item.append(tools, label('Nombre', field(a.name, 'text', v => a.name = v, 140)), label('Descanso (s, opcional)', numberField(a.rest_s, v => a.rest_s = v)));
        const notes = el('textarea');
        notes.value = a.notes ?? '';
        notes.maxLength = 2000;
        notes.rows = 2;
        notes.oninput = () => { a.notes = notes.value; dirty = true; };
        item.append(label('Notas', notes));
        for (const [qIndex, q] of a.quantities.entries()) {
            const qr = el('div', undefined, 'quantity-row');
            qr.append(label('Cantidad', numberField(q.value, v => q.value = v ?? NaN)), label('Unidad', choose(q.unit, units.map(u => [u, unitLabels[u]]), v => q.unit = v)), btn('×', () => structural(() => a.quantities.splice(qIndex, 1))));
            item.append(qr);
        }
        item.append(btn('+ Cantidad', () => { if (a.quantities.length < 20)
            structural(() => a.quantities.push({ value: 1, unit: 'reps' })); }));
        c.append(item);
    }
    c.append(btn('+ Ejercicio', () => { if (b.activities.length < 100)
        structural(() => b.activities.push({ id: uuid(), position: b.activities.length, name: '', quantities: [] })); }));
    box.append(c);
} }
function draft() { return { tenant_id: tenant, program_id: val('program'), local_date: val('date'), title: val('title'), objective: val('objective'), blocks: structuredClone(blocks) }; }
$('draft-form').addEventListener('submit', e => { e.preventDefault(); const d = draft(), s = editing, reason = val('reason'); void write(async () => { if (s)
    await repo.revise(d, s.id, s.current_revision_id, restoreFrom || s.status === 'archived' ? 'restored' : 'updated', reason);
else
    await repo.create(d); focus = d.local_date; select('view').value = 'week'; $('calendar-panel').hidden = false; $('programs-panel').hidden = true; $('tab-calendar').className = 'primary'; $('tab-programs').className = ''; }, 'Borrador guardado y evento registrado.'); });
async function transition(s, action) { if (busy || !leave())
    return; const r = current(s); if (!r)
    return; const reason = prompt(action === 'published' ? 'Publicación local. Motivo:' : action === 'archived' ? 'Archivado sin borrar. Motivo:' : 'Restauración como borrador. Motivo:'); if (reason === null)
    return; await write(() => repo.revise({ tenant_id: tenant, program_id: s.program_id, local_date: s.local_date, title: r.title, objective: r.objective, blocks: r.blocks }, s.id, s.current_revision_id, action, reason), 'Estado actualizado; revisión y evento registrados.'); }
function history(s) { if (busy || !leave())
    return; closeEditors(); const box = $('history-list'); box.replaceChildren(); const list = snapshot.revisions.filter(r => r.session_id === s.id).sort((a, b) => b.number - a.number); for (const r of list) {
    const card = el('article', undefined, 'revision-card');
    card.append(el('h3', `Revisión ${r.number} · ${stateLabel(r.state)}`), el('p', r.title), el('p', `${r.local_date ?? s.local_date} · ${new Date(r.created_at).toLocaleString('es-ES')}`, 'muted'), el('p', r.reason), el('p', r.objective), displayBlocks(r));
    if (!programBy(s.program_id)?.archived)
        card.append(btn('Recuperar como nuevo borrador', () => openSession(s, s.local_date, r)));
    box.append(card);
} $('history-panel').hidden = false; $('history-panel').scrollIntoView({ block: 'start' }); }
select('program').onchange = () => { const p = selected(), old = programBy(previousProgram); if (p && old && p.sport_code !== old.sport_code && blocks.length) {
    if (!confirm('El cambio de disciplina requiere empezar los bloques de nuevo. ¿Continuar?')) {
        select('program').value = previousProgram;
        return;
    }
    blocks = [];
} previousProgram = val('program'); dirty = true; updateProfile(); renderBlocks(); };
$('example').onclick = () => { const p = selected(); if (p && (!blocks.length || confirm('¿Sustituir los bloques actuales por ejemplos sintéticos?')))
    structural(() => blocks = demoBlocks(p.sport_code)); };
$('add-block').onclick = () => { const p = selected(); if (p && blocks.length < 50)
    structural(() => blocks.push({ id: uuid(), position: blocks.length, type: 'warmup', duration_s: null, profile_version: 1, activities: [] })); };
for (const id of ['draft-form', 'program-form'])
    $(id).addEventListener('input', () => { dirty = true; });
$('cancel-session').onclick = $('cancel-program').onclick = () => { if (!busy && leave())
    closeEditors(); };
$('close-history').onclick = () => { $('history-panel').hidden = true; };
$('tab-calendar').onclick = () => showSection(false);
$('tab-programs').onclick = () => showSection(true);
$('new-session').onclick = () => openSession();
$('new-program').onclick = () => openProgram();
select('view').onchange = select('filter').onchange = input('show-archived').onchange = () => { if (snapshot)
    renderCalendar(); };
input('focus-date').onchange = () => { if (isCivilDate(val('focus-date'))) {
    focus = val('focus-date');
    renderCalendar();
} };
for (const [id, n] of [['previous', -1], ['next', 1]])
    $(id).onclick = () => { if (!snapshot)
        return; focus = val('view') === 'month' ? moveMonth(focus, n) : addDays(focus, n * (val('view') === 'week' ? 7 : 1)); renderCalendar(); };
$('today').onclick = () => { if (snapshot) {
    focus = todayInZone(snapshot.organizations[0]?.timezone ?? 'Europe/Madrid');
    renderCalendar();
} };
window.addEventListener('beforeunload', e => { if (dirty && activeEditor()) {
    e.preventDefault();
    e.returnValue = '';
} });
async function init() { try {
    repo = await openRepository();
    await repo.initialize();
    const all = await repo.snapshot();
    const org = all.organizations[0];
    if (!org)
        throw Error('No existe entorno demo');
    tenant = org.id;
    focus = todayInZone(org.timezone);
    await refresh();
    msg('Almacenamiento local preparado. Sólo datos sintéticos.');
}
catch (e) {
    msg('No se puede iniciar: ' + error(e), true);
} }
$('version').textContent = VERSION;
void init();
