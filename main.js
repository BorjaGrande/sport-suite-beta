import { VERSION, todayInZone, weekOf, addDays } from '../../packages/core/model.js';
import { PROFILES, BLOCK_LABELS, demoBlocks } from '../../packages/sports/profiles.js';
import { openRepository } from '../../modules/planner/repository.js';
const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined)
    n.textContent = text; if (cls)
    n.className = cls; return n; };
const date = $('date'), program = $('program'), title = $('title'), objective = $('objective'), form = $('draft-form'), save = $('save'), status = $('status');
let repo, snapshot, focus = '', busy = false;
const message = (s, error = false) => { status.textContent = s; status.dataset.state = error ? 'error' : 'ok'; };
const selected = () => snapshot.programs.find(p => p.id === program.value);
const fmt = (s) => new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(s + 'T12:00:00Z'));
function profilePreview() { const p = selected(); $('profile-description').textContent = p ? PROFILES[p.sport_code].description : ''; }
function showSession(s, r, p) { const card = el('article', undefined, 'session'); card.append(el('span', p ? PROFILES[p.sport_code].label : 'Programa desconocido', 'sport'), el('h3', r?.title ?? 'Revisión no disponible'), el('p', s.status === 'draft' ? 'Borrador local' : s.status, 'muted')); if (r?.objective)
    card.append(el('p', r.objective)); if (r) {
    const details = el('details');
    details.append(el('summary', `${r.blocks.length} bloques · revisión ${r.number}`));
    for (const b of r.blocks) {
        const line = el('div', undefined, 'block');
        line.append(el('strong', BLOCK_LABELS[b.type] + (b.duration_s === null ? '' : ` · ${b.duration_s} s`)));
        for (const a of b.activities)
            line.append(el('p', a.name + (a.quantities.length ? ' · ' + a.quantities.map(q => `${q.value} ${q.unit}`).join(' / ') : '')));
        if (b.timer)
            line.append(el('small', `Formato ${b.timer.mode.toUpperCase()}`));
        details.append(line);
    }
    card.append(details);
} return card; }
function render() { const week = weekOf(focus); $('week-title').textContent = `Semana ${week.week} · ${week.year}`; $('week-range').textContent = `${fmt(week.start)} – ${fmt(week.end)}`; const holder = $('week'); holder.replaceChildren(); for (let i = 0; i < 7; i++) {
    const day = addDays(week.start, i), col = el('section', undefined, 'day');
    const button = el('button', fmt(day), 'day-button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(day === date.value));
    button.addEventListener('click', () => { date.value = day; render(); });
    col.append(button);
    const sessions = snapshot.sessions.filter(s => s.local_date === day);
    if (!sessions.length)
        col.append(el('p', 'Sin sesiones', 'muted empty'));
    for (const s of sessions)
        col.append(showSession(s, snapshot.revisions.find(r => r.id === s.current_revision_id), snapshot.programs.find(p => p.id === s.program_id)));
    holder.append(col);
} $('session-count').textContent = String(snapshot.sessions.length); $('event-count').textContent = String(snapshot.events.length); $('program-count').textContent = String(snapshot.programs.length); }
async function refresh() { snapshot = await repo.snapshot(); render(); }
async function init() { try {
    repo = await openRepository();
    await repo.initialize();
    snapshot = await repo.snapshot();
    const org = snapshot.organizations[0];
    if (!org)
        throw Error('No existe entorno demo');
    focus = todayInZone(org.timezone);
    date.value = focus;
    for (const p of snapshot.programs) {
        const o = el('option', p.name);
        o.value = p.id;
        program.append(o);
    }
    profilePreview();
    render();
    save.disabled = false;
    message('Almacenamiento local preparado. Sólo datos sintéticos.');
}
catch (e) {
    message(`No se puede iniciar: ${e instanceof Error ? e.message : String(e)}`, true);
} }
program.addEventListener('change', profilePreview);
date.addEventListener('change', () => { if (date.value && date.validity.valid) {
    focus = date.value;
    render();
} });
for (const [id, n] of [['previous', -7], ['next', 7]])
    $(id).addEventListener('click', () => { if (!focus)
        return; focus = addDays(focus, n); date.value = focus; render(); });
$('today').addEventListener('click', () => { if (!snapshot)
    return; focus = todayInZone(snapshot.organizations[0]?.timezone ?? 'Europe/Madrid'); date.value = focus; render(); });
form.addEventListener('submit', async (e) => { e.preventDefault(); if (busy || !repo)
    return; const p = selected(); if (!p)
    return; busy = true; save.disabled = true; message('Guardando…'); try {
    await repo.create({ tenant_id: p.tenant_id, program_id: p.id, local_date: date.value, title: title.value, objective: objective.value, blocks: $('with-blocks').checked ? demoBlocks(p.sport_code) : [] });
    focus = date.value;
    title.value = '';
    objective.value = '';
    try {
        await refresh();
        message('Borrador guardado y evento registrado.');
    }
    catch {
        message('Borrador guardado, pero no se pudo actualizar la vista. Recarga la página.', true);
    }
}
catch (e) {
    message(`No se pudo guardar: ${e instanceof Error ? e.message : String(e)}`, true);
}
finally {
    busy = false;
    save.disabled = false;
} });
$('version').textContent = VERSION;
void init();
