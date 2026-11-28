import { uuid, SCHEMA_VERSION } from '../../packages/core/model.js';
import { createDraft, reviseSession, changeProgram } from '../../packages/core/domain.js';
export const DB_NAME = 'sport-suite-planner-v1';
export const STORES = ['organizations', 'programs', 'sessions', 'revisions', 'templates', 'events', 'settings'];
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
export async function openRepository(name = DB_NAME) {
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
