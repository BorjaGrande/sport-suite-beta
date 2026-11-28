"""Chromium E2E: same secure origin, intercepted static HTML, real IndexedDB. No network."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
URL='https://planner-test.example/sport-suite-beta/'
checks=[]
def check(name,condition=True):
    assert condition,name
    checks.append(name);print('OK',name,flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':390,'height':844});page=ctx.new_page();errors=[];external=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    active=[ROOT/'tests/fixtures/alpha1.html']
    def route(r):
        if r.request.url==URL:r.fulfill(status=200,content_type='text/html',body=active[0].read_text())
        else:external.append(r.request.url);r.abort()
    ctx.route('**/*',route)
    page.goto(URL,timeout=10000)
    expect(page.locator('#save')).to_be_enabled(timeout=5000)
    expect(page.locator('#program-count')).to_have_text('2')
    page.locator('#date').fill('2026-11-28');page.locator('#program').select_option(label='Rugby · Demo');page.locator('#title').fill('Legacy rugby');page.locator('#save').click();expect(page.locator('#event-count')).to_have_text('1');check('Alpha 1: datos sintéticos guardados en IndexedDB real')
    active[0]=ROOT/'release/index.html';page.reload();expect(page.locator('#version')).to_have_text('0.1.0-alpha.2');expect(page.locator('#session-count')).to_have_text('1');expect(page.locator('#event-count')).to_have_text('1');check('Actualización Alpha 1 a Alpha 2 conserva datos y eventos')
    page.locator('#focus-date').fill('2026-11-28');card=page.locator('.session').filter(has_text='Legacy rugby');expect(card).to_be_visible();card.get_by_text('Editar',exact=True).click();page.locator('#title').fill('Rugby editado');page.locator('#reason').fill('Prueba de actualización');page.locator('#date').fill('2026-12-01');page.locator('#save').click();expect(page.locator('#event-count')).to_have_text('2');expect(page.locator('.session').filter(has_text='Rugby editado')).to_be_visible();check('Edición y traslado de sesión')
    card=page.locator('.session').filter(has_text='Rugby editado');card.get_by_text('Historial',exact=True).click();expect(page.locator('#history-list')).to_contain_text('Legacy rugby');expect(page.locator('#history-list')).to_contain_text('2026-11-28');expect(page.locator('#history-list')).to_contain_text('Revisión 2');check('Historial de ambas revisiones y fecha anterior')
    page.locator('#close-history').click();page.locator('#view').select_option('month');expect(page.locator('#week-title')).to_contain_text('diciembre');check('Vista mensual',page.locator('#week .day').count() in [28,35,42]);page.locator('#view').select_option('day');expect(page.locator('#week .day')).to_have_count(1);check('Vista diaria')
    page.locator('#tab-programs').click();page.locator('#new-program').click();page.locator('#program-name').fill('CF personalizado');page.locator('#program-form button[type=submit]').click();expect(page.locator('#program-count')).to_have_text('3');expect(page.locator('#event-count')).to_have_text('3');check('Programa personalizado y evento')
    page.locator('#tab-calendar').click();page.locator('#new-session').click();page.locator('#program').select_option(label='CF personalizado');page.locator('#title').fill('CF editor');page.locator('#date').fill('2026-12-01');page.locator('#example').click();page.locator('#add-block').click();b=page.locator('.block-editor').last;b.get_by_text('+ Ejercicio',exact=True).click();b.get_by_label('Nombre',exact=True).fill('Ejercicio sintético');b.get_by_label('Descanso (s, opcional)').fill('30');b.get_by_text('+ Cantidad',exact=True).click();b.get_by_label('Cantidad',exact=True).fill('5');page.locator('#save').click();expect(page.locator('#session-count')).to_have_text('2');expect(page.locator('#event-count')).to_have_text('4');check('Editor de bloques, actividad, cantidades y descanso')
    card=page.locator('.session').filter(has_text='CF editor');card.locator('summary').click();expect(card).to_contain_text('Descanso 30 s');check('Detalle de cantidades y descanso')
    page.on('dialog',lambda d:d.accept('Prueba de estado') if d.type=='prompt' else d.accept());card.get_by_text('Publicar',exact=True).click();expect(page.locator('#session-count')).to_have_text('1');expect(page.locator('#event-count')).to_have_text('5');check('Publicación local');card=page.locator('.session').filter(has_text='CF editor');card.get_by_text('Archivar',exact=True).click();expect(page.locator('#event-count')).to_have_text('6');page.locator('#show-archived').check();card=page.locator('.session').filter(has_text='CF editor');expect(card).to_contain_text('Archivado');card.get_by_text('Restaurar',exact=True).click();expect(page.locator('#event-count')).to_have_text('7');expect(page.locator('#session-count')).to_have_text('2');check('Archivar y restaurar sin borrar')
    page.reload();expect(page.locator('#event-count')).to_have_text('7');expect(page.locator('#session-count')).to_have_text('2');check('Persistencia tras recarga')
    check('Sin desbordamiento en viewport 390px',page.evaluate('document.documentElement.scrollWidth <= innerWidth'));page.screenshot(path=str(ROOT/'docs/captura-movil.png'));page.set_viewport_size({'width':1366,'height':900});page.screenshot(path=str(ROOT/'docs/captura-escritorio.png'));check('Sin errores JS',not errors);check('Sin peticiones externas',not external)
    ctx.close();browser.close()
print(f'{len(checks)}/{len(checks)} comprobaciones navegador superadas.')
