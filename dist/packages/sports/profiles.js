import { uuid, isUUID } from '../core/model.js';
export const PROFILES = { crossfit: { code: 'crossfit', label: 'CrossFit', version: 1, allowedBlockTypes: ['mobility', 'warmup', 'strength', 'skill', 'wod', 'accessory', 'conditioning', 'cooldown', 'other'], description: 'Fuerza, habilidades y WOD con cronómetro opcional.' }, rugby: { code: 'rugby', label: 'Rugby', version: 1, allowedBlockTypes: ['mobility', 'warmup', 'strength', 'power', 'conditioning', 'technical', 'tactical', 'contact', 'recovery', 'cooldown', 'other'], description: 'Preparación física, técnica, táctica y recuperación sin WOD obligatorio.' } };
export const BLOCK_LABELS = { mobility: 'Movilidad', warmup: 'Calentamiento', strength: 'Fuerza', skill: 'Habilidad', wod: 'WOD', accessory: 'Accesorios', power: 'Potencia', conditioning: 'Acondicionamiento', technical: 'Técnica', tactical: 'Táctica', contact: 'Contacto', recovery: 'Recuperación', cooldown: 'Vuelta a la calma', other: 'Otro' };
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
export function validateTimer(t) { if (!t || typeof t !== 'object')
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
export function timerDuration(t) { switch (t.mode) {
    case 'amrap': return t.duration_s;
    case 'fortime': return t.cap_s || null;
    case 'emom': return t.intervals * t.interval_s;
    case 'tabata': return t.blocks * t.rounds_per_block * (t.work_s + t.rest_s) + (t.blocks - 1) * t.between_blocks_s;
} }
export const units = ['reps', 'sets', 'm', 's', 'kg', 'percent_1rm', 'rpe', 'W', 's/km', 's/100m'];
export function validateBlocks(sport, blocks) { const p = PROFILES[sport]; if (!p)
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
export function demoBlocks(sport) { const b = (position, type, duration_s, name, quantities = []) => ({ id: uuid(), position, type, duration_s, profile_version: 1, activities: [{ id: uuid(), position: 0, name, quantities }] }); if (sport === 'crossfit') {
    const wod = b(2, 'wod', 480, 'Air squat', [{ value: 6, unit: 'reps' }]);
    wod.timer = { mode: 'amrap', duration_s: 480 };
    wod.activities.push({ id: uuid(), position: 1, name: 'Sit-up', quantities: [{ value: 8, unit: 'reps' }] });
    return [b(0, 'warmup', 300, 'Movilidad dinámica'), b(1, 'strength', null, 'Sentadilla', [{ value: 3, unit: 'sets' }, { value: 5, unit: 'reps' }]), wod];
} return [b(0, 'warmup', 300, 'Activación dinámica'), b(1, 'power', null, 'Aceleración', [{ value: 4, unit: 'sets' }, { value: 10, unit: 'm' }]), b(2, 'technical', 600, 'Técnica colectiva'), b(3, 'cooldown', 300, 'Vuelta a la calma')]; }
