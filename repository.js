import { uuid, SCHEMA_VERSION } from '../../packages/core/model.js';
import { createDraft } from '../../packages/core/domain.js';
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
            throw Error('Límite local de 1000 sesiones alcanzado'); const d = createDraft(input, org, program); tx.objectStore('sessions').add(d.session); tx.objectStore('revisions').add(d.revision); tx.objectStore('events').add(d.event); return d.session; }); }, close() { db.close(); } };
}
