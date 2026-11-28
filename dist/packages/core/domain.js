import { isCivilDate, isUUID, uuid } from './model.js';
import { validateBlocks } from '../sports/profiles.js';
export function createDraft(input, org, program, now = new Date()) { if (program.archived || org.kind !== 'demo' || org.data_class !== 'synthetic' || org.id !== org.tenant_id || !isUUID(org.id) || input.tenant_id !== org.id || program.tenant_id !== org.id || input.program_id !== program.id || !isUUID(program.id))
    throw Error('Organización o programa incompatible'); if (!isCivilDate(input.local_date) || typeof input.title !== 'string' || !input.title.trim() || input.title.length > 140 || typeof input.objective !== 'string' || input.objective.length > 2000)
    throw Error('Fecha, título u objetivo inválidos'); const errors = validateBlocks(program.sport_code, input.blocks); if (errors.length)
    throw Error(errors.join('; ')); const id = uuid(), rev = uuid(), ts = now.toISOString(); return { session: { id, tenant_id: org.id, program_id: program.id, local_date: input.local_date, current_revision_id: rev, status: 'draft' }, revision: { id: rev, tenant_id: org.id, session_id: id, number: 1, title: input.title.trim(), objective: input.objective, sport_code: program.sport_code, state: 'draft', local_date: input.local_date, program_id: program.id, program_name: program.name, created_at: ts, reason: 'Creación inicial', blocks: structuredClone(input.blocks) }, event: { event_id: uuid(), schema_version: 1, tenant_id: org.id, aggregate_type: 'session', aggregate_id: id, aggregate_version: 1, event_type: 'session.created', occurred_at: ts, recorded_at: ts, source: 'planner', data_class: 'synthetic', payload: { revision_id: rev } } }; }
export function reviseSession(input, org, program, current, previous, expected, action, reason, now = new Date()) {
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
export function changeProgram(org, input, previous, hasSessions = false, now = new Date()) {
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
