"""The Pilotage package installs through `hermes plugins install` (docs/pilotage.md)."""

import json
import re
from pathlib import Path

PKG = Path(__file__).resolve().parent.parent


def test_shipped_text_has_no_restart_commands():
    forbidden = re.compile(r'\b(?:systemctl|reboot|launchctl)\b|\bgateway\s+restart\b|\bshutdown\s+-r\b', re.IGNORECASE)
    for path in PKG.rglob('*'):
        if path.is_file() and path.suffix in {'.py', '.js', '.json', '.yaml', '.sh'} and not any(part in {'tests', 'docs', '.git', '__pycache__'} for part in path.relative_to(PKG).parts):
            assert not forbidden.search(path.read_text(encoding='utf-8')), str(path)


def test_modal_focus_browser():
    import os
    import shutil
    import subprocess

    import pytest
    if not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')) or not shutil.which('node'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    subprocess.run(['node', str(PKG / 'tests/modal_focus_browser.cjs')], check=True, timeout=120)


def test_queue_house_browser():
    import os
    import shutil
    import subprocess

    import pytest
    if not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')) or not shutil.which('node'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    subprocess.run(['node', str(PKG / 'tests/queue_house_browser.cjs')], check=True)


def test_rack_header_browser():
    import os
    import shutil
    import subprocess

    import pytest
    if not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')) or not shutil.which('node'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    subprocess.run(['node', str(PKG / 'tests/rack_header_browser.cjs')], check=True)


def test_card_code_browser():
    import os
    import shutil
    import subprocess

    import pytest
    if not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')) or not shutil.which('node'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    subprocess.run(['node', str(PKG / 'tests/card_code_browser.cjs')], check=True)


def test_card_sheet_native_drawer_wiring():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    sheet = js.split('function CardSheet(', 1)[1].split('\n  function Queue(', 1)[0]
    for endpoint in ('card/move', 'card/comment', 'card/attach', 'card/models'):
        assert endpoint in sheet
    # 3.17: Comments only; Activity, Runs and Log were removed on request.
    assert "'sheetComments'" in sheet and 'card/log' not in sheet and 'role:\'tab\'' not in sheet
    for gone in ('sheetActivity', 'sheetRuns', 'sheetLog', 'function eventLine'):
        assert gone not in js
    assert '30000' in sheet
    # Status menu rows: icon and text on one line, current state highlighted on the whole row.
    assert "'aria-current'" in sheet and ".menu-list .btn.on{" in js
    assert "more:'MoreHorizontal'" in js and '.sheet-link{' in js


def test_sheet_download_all_copy_chip_and_status_colours():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    sheet = js.split('function CardSheet(', 1)[1].split('\n  function Queue(', 1)[0]
    assert 'card/attachments/zip' in sheet
    assert "icon(key, 'st st-' + key)" in js
    for status in ('running', 'blocked', 'done', 'ready', 'review', 'scheduled', 'triage', 'todo'):
        assert '.ico.st-' + status in js
    assert '.card-sheet .sheet-id .ico{display:none}' not in js
    assert '.card-sheet .sheet-id .ico{width:12px;height:12px}' in js


def test_sheet_head_attachments_zoom_and_reply_spacing():
    # Owner, 20/12 on 3.18.0: copy chip at the right of the header, « Tout télécharger » as an icon beside the
    # attachments title, download pictogram without frame, zoom in the opened image, room above the reply form.
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    sheet = js.split('function CardSheet(', 1)[1].split('\n  function Queue(', 1)[0]
    head = sheet.split("className:'sheet-head-row'", 1)[1].split("h(CardModels", 1)[0]
    assert head.index("h('h2'") < head.index('sheet-number-copy') < head.index("iconName:'more'") < head.index("className:'btn sheet-close'")
    assert 'sheet-spacer' not in js
    assert "className:'sheet-icon sheet-download-all'" in sheet and "t('sheetDownloadAll')" not in sheet
    assert "'btn sheet-att-get'" not in js and "'sheet-icon sheet-att-get'" in js
    assert '.pilotage .sheet-icon .ico{display:block;width:18px;height:18px;margin:0}' in js
    viewer = js.split('function ZoomViewer(', 1)[1].split('\n  function ', 1)[0]
    for needle in ("addEventListener('wheel'", "{passive:false}", 'onPointerMove', 'onDoubleClick', "t('sheetZoomIn')", "t('sheetZoomOut')", "t('sheetZoomFit')"):
        assert needle in viewer
    assert 'h(ZoomViewer,{zoom' in sheet
    assert sheet.count("sheet-reply") == 3 and '.pilotage .sheet-reply{margin-top:28px}' in js
    assert sheet.index("id:'description'") < sheet.index("className:'sheet-update'") < sheet.index("className:'sheet-reply'") < sheet.index("id:'comments'")


def test_pilotage_address_navigation_and_cold_start():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    assert 'function readAddress()' in js and 'function writeAddress(' in js
    for key in ('projet', 'vue', 'carte', 'historique', 'point'):
        assert key in js.split('const ADDRESS_KEYS', 1)[1].split(';', 1)[0]
    assert "!== '/pilotage'" in js
    assert "addEventListener('hashchange'" in js
    assert "addEventListener('popstate'" in js
    bookmark = js.split("if (query.has('pilotage'))", 1)[1]
    assert 'ADDRESS_KEYS' in bookmark and 'ADDRESS_ALIASES' in bookmark and "host.navigate('/pilotage'" in bookmark


def test_queue_unknown_limit_is_not_rendered_as_full():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    assert "desks.max == null ? 'queueUnknownLimit'" in js
    assert "queueUnknownLimit:" in js


def test_package_has_both_halves_and_one_version():
    yaml = (PKG / "plugin.yaml").read_text()
    assert re.search(r"^name: pilotage$", yaml, re.MULTILINE)
    version = re.search(r"^version: (\S+)$", yaml, re.MULTILINE).group(1)
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert version == '3.81.4'
    assert 'function Queue(' in js and 'function CardSheet(' in js
    assert f"const VERSION = '{version}';" in js
    assert (PKG / "dashboard" / "plugin_api.py").is_file()
    # The API reports the manifest version: the page compares it with its own (« Version x disponible »).
    assert json.loads((PKG / "dashboard" / "manifest.json").read_text())["version"] == version


def test_release_needs_readme_visuals_checked(tmp_path):
    import subprocess
    import sys
    release = json.loads((PKG / 'pilotage.json').read_text())['release']
    assert 'tests/check_release_visuals.py' in release['test']
    (tmp_path / 'docs/img').mkdir(parents=True)
    (tmp_path / 'plugin.yaml').write_text('version: 1.2.0\n')
    (tmp_path / 'README.md').write_text('![v](https://img.shields.io/badge/version-1.2.0-blue)')
    check = lambda: subprocess.run([sys.executable, str(PKG / 'tests/check_release_visuals.py'), str(tmp_path)],
                                   capture_output=True, check=False, text=True)
    (tmp_path / 'docs/img/VERSION').write_text('1.1.0\n')
    assert 'not checked for 1.2.0' in check().stderr
    (tmp_path / 'docs/img/VERSION').write_text('1.2.0\n')
    assert check().returncode == 0


def test_package_declares_sdk_plugin():
    import importlib.util

    from hermes_sdk import Plugin
    spec = importlib.util.spec_from_file_location('pilotage_package_test', PKG / '__init__.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    assert isinstance(module.plugin, Plugin)
    assert {sub.hook.name for sub in module.plugin.subscriptions} == {
        'on_human_input_request', 'on_human_input_resolved', 'post_approval_response',
        'pre_llm_call', 'transform_terminal_output'}


def test_touch_targets_have_44px_minimum_on_coarse_or_narrow_screens():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    css = re.search(r'const CSS_TOUCH = `(.*?)`;', js, re.DOTALL).group(1)
    assert '@media (pointer:coarse),(max-width:760px)' in css
    selector, declarations = css.split('{', 2)[1:]
    for control in ('button', 'a[href]', 'select', 'input', 'textarea', '[role=button]', 'summary', '[tabindex="0"]'):
        assert control in selector
    assert 'min-width:44px' in declarations
    assert 'min-height:44px' in declarations
    assert re.search(r'\+\s*CSS_TOUCH\s*;', js)


def test_text_is_never_under_12px_nor_dimmed_by_opacity():
    # Rule 10 (WCAG 1.4.3): labels stay readable. No font under 12 px, and no text block dimmed with
    # opacity: a quieter text takes a theme text colour, accent and alert text are mixed with the ink.
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    page = js.split("// Pilotage, ", 1)[1]
    sizes = [float(v) for v in re.findall(r'font(?:-size)?:[^;}]*?(?<![\w.])(\d+(?:\.\d+)?)px', page)]
    assert sizes and min(sizes) >= 12, sorted(set(sizes))[:5]
    assert '.pilotage small{font-size:12px}' in page  # the browser default for <small> is relative
    assert '--amber-text:color-mix(in srgb,var(--amber)' in page
    assert '--red-text:color-mix(in srgb,var(--red)' in page
    assert not re.search(r'(?<![-\w])color:var\(--red\)', page)
    for rule in re.findall(r'[^{}]+\{[^{}]*opacity:\.\d+[^{}]*\}', page):
        selector = rule.split('{')[0]
        assert re.search(r'\.ico|:disabled', selector), selector


def test_page_uses_host_theme_with_status_palette():
    # The overview status palette is the sole fixed-colour exception to the host theme.
    js = (PKG / "desktop" / "plugin.js").read_text()
    page = js.split("// Pilotage, ", 1)[1]
    assert "fonts.googleapis" not in page
    assert not re.search(r"Fraunces|JetBrains Mono", page)
    css = page.split("const CSS", 1)[1]
    css = re.sub(r'\.pilotage\{--status-triage:[^}]+\}', '', css, count=1)
    assert not re.findall(r"#[0-9a-fA-F]{3,8}\b", css)
    assert "var(--ui-text-primary" in css
    assert '.pilotage .release-dot.is-live{background:var(--ok);border-color:var(--ok)}' in css


def test_page_radii_follow_the_host():
    js = (PKG / "desktop" / "plugin.js").read_text()
    css = json.loads(re.search(r'const CSS = ("(?:[^"\\]|\\.)*");', js).group(1))
    radii = re.findall(r'(?<![\w-])border(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*([^;}]+)', css)
    assert radii
    for value in radii:
        remainder = re.sub(r'var\(--r-[\w-]+\)|calc|inherit|0|[\s()+*/.-]', '', value)
        assert not remainder, value
    for name in ('chip', 'control', 'card', 'floating', 'round'):
        assert re.search(rf'--r-{name}:\s*var\(--portal-radius-', css)


def test_page_icons_use_available_host_mappings():
    import pytest
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert 'sdk.icons' in js and 'sdk.PixelIcon' in js
    host = Path.home() / '.hermes/hermes-agent/apps/desktop/src/lib'
    icons, registry = host / 'icons.ts', host / 'pixel-icon-registry.ts'
    if not icons.is_file() or not registry.is_file():
        pytest.skip('Hermes desktop icon sources unavailable')
    for mapping, file in (('HOST', icons), ('PIXEL', registry)):
        block = re.search(rf'const {mapping} = \{{(.*?)\}};', js, re.DOTALL).group(1)
        values = re.findall(r":\s*'([^']+)'", block)
        assert values
        source = file.read_text()
        for value in values:
            pattern = rf'export const {re.escape(value)}\b' if mapping == 'HOST' else rf"(?:'|\")?{re.escape(value)}(?:'|\")?\s*:"
            assert re.search(pattern, source), (mapping, value)


def test_icon_rendering_and_live_shell_switch():
    import shutil
    import subprocess

    import pytest
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const fragment = src.slice(src.indexOf('  const HOST ='), src.indexOf('  const linkIcon ='));
let state, effect, observer, disconnected = false;
const root = {dataset:{}};
const sdk = {icons:{RefreshCw:'host-refresh'}, PixelIcon:'pixel'};
const ctx = {sdk, document:{documentElement:root}, ICONS:{minus:'path-minus', facebook:'brand', out:'out'},
  h:(type, props) => ({type, props}),
  useState:init => [state === undefined ? (state = init()) : state, v => {state = v}],
  useEffect:fn => {if (!effect) effect = fn},
  MutationObserver:class {constructor(cb){this.cb=cb; observer=this} observe(target, opts){assert.equal(target,root); assert.deepEqual(Array.from(opts.attributeFilter), ['data-shell'])} disconnect(){disconnected=true}}};
vm.runInNewContext(fragment + '\nthis.render=Ico;', ctx);
assert.equal(ctx.render({name:'minus'}).type, 'svg');
const cleanup = effect();
root.dataset.shell='portal'; observer.cb();
assert.equal(ctx.render({name:'minus'}).type, 'pixel');
assert.equal(ctx.render({name:'minus'}).props.name, 'minus');
assert.equal(ctx.render({name:'refresh-cw'}).type, 'host-refresh');
assert.equal(ctx.render({name:'facebook'}).props.dangerouslySetInnerHTML.__html, 'brand');
delete sdk.PixelIcon; assert.equal(ctx.render({name:'minus'}).type, 'svg');
cleanup(); assert(disconnected);
"""
    subprocess.run(['node', '-e', script, str(PKG / 'desktop' / 'plugin.js')], check=True)


def test_quick_search_hides_internal_card_and_board_labels():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    search = js.split('function QuickSearch(', 1)[1].split('\n  function ProjectPane(', 1)[0]
    assert '[item.project && item.project.name, CARD_STATUS[item.status] || item.status]' in search
    assert "searchPlaceholder:'Projet ou titre de carte'" in js


def test_counted_words_agree_with_their_number():
    # « 1 attempt out of 3 », not « 1 attempts »: the noun follows the number it counts,
    # and no counted string hedges with « (s) ».
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert "t('metricRetries' + plural(m.reprises)" in js
    assert "t('metricWaitingSub' + plural(m.attentes)" in js
    for lang in ("en", "fr", "de"):
        block = js.split(f"\n    {lang}: {{", 1)[1].split("\n    }", 1)[0]
        keys = dict(re.findall(r"(\w+):[\"']((?:[^\"'\\]|\\.)*)[\"']", block))
        for key, text in keys.items():
            if key.endswith(("One", "Other")):
                assert "(s)" not in text, (lang, key)
        assert len(keys) > 100, lang
        expected = {
            'fr': {'queueAgentsOne': '{running} agent au travail', 'queueAgentsOther': '{running} agents au travail', 'queueQueuedZero': 'aucune carte en file', 'queueQueuedOne': '{ready} carte en file', 'queueQueuedOther': '{ready} cartes en file'},
            'en': {'queueAgentsOne': '{running} agent at work', 'queueAgentsOther': '{running} agents at work', 'queueQueuedZero': 'no cards queued', 'queueQueuedOne': '{ready} card queued', 'queueQueuedOther': '{ready} cards queued'},
            'de': {'queueAgentsOne': '{running} Agent arbeitet', 'queueAgentsOther': '{running} Agenten arbeiten', 'queueQueuedZero': 'keine Karte in der Warteschlange', 'queueQueuedOne': '{ready} Karte in der Warteschlange', 'queueQueuedOther': '{ready} Karten in der Warteschlange'},
        }
        for key, value in expected[lang].items():
            assert keys[key] == value
    assert "'queueAgents' + plural(data.running.total)" in js
    assert "'queueQueued' + (data.counts.ready === 0 ? 'Zero' : plural(data.counts.ready))" in js
    import subprocess
    script = r"""
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const dict=src.slice(src.indexOf('  const I18N ='),src.indexOf('  const typo ='));
const line=src.split('\n').find(l=>l.includes('const queueHeadline = '));
const ctx={config:{language:'fr'}, data:null, h:(_tag,_props,child)=>child};
vm.createContext(ctx);
vm.runInContext(dict+line+'\nthis.headline = queueHeadline;',ctx);
function render(lang,running,max,ready,blocked) {ctx.config.language=lang; ctx.data={running:{total:running},counts:{ready}}; return ctx.headline(ctx.data,{max,blocked});}
assert.equal(render('fr',0,null,0),'0 agent au travail · limite globale inconnue · aucune carte en file');
assert.equal(render('en',1,null,1),'1 agent at work · global limit unknown · 1 card queued');
assert.equal(render('fr',0,3,0),'0 agent au travail sur 3 · aucune carte en file');
assert.equal(render('fr',1,3,1),'1 agent au travail sur 3 · 1 carte en file');
assert.equal(render('fr',2,3,2),'2 agents au travail sur 3 · 2 cartes en file');
assert.equal(render('fr',3,3,0),'3 agents au travail sur 3 : limite atteinte · aucune carte en file');
assert.equal(render('fr',3,12,5,true),'3 agents au travail · bloqué · 5 cartes en file');
assert.equal(render('en',0,3,0),'0 agents at work out of 3 · no cards queued');
assert.equal(render('en',1,3,1),'1 agent at work out of 3 · 1 card queued');
assert.equal(render('en',2,3,2),'2 agents at work out of 3 · 2 cards queued');
assert.equal(render('en',3,3,1),'3 agents at work out of 3: limit reached · 1 card queued');
"""
    subprocess.run(['node', '-e', script, str(PKG / 'desktop' / 'plugin.js')], check=True)


def test_french_dictionary_uses_consistent_queue_words():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    fr = js.split('\n    fr: {', 1)[1].split('\n    }', 1)[0]
    for old in ("T'attendent", 'T’attendent', 'Ce qui t', 'Attend ta réponse'):
        assert old.lower() not in fr.lower()
    assert not re.search(r'\bworkers?\b', fr, re.IGNORECASE)


def test_linkedin_and_x_show_their_text_marks():
    # Owner, 16/12: « ceux de linkedin et X étaient bien, remets les » — the 3.0.1 bold « in » / « 𝕏 »
    # on the channel chip, the twin-post chip and the « + LinkedIn / + X » button; other networks keep a picto.
    import shutil
    import subprocess

    import pytest
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert "channelIcon" not in js and "twitter:" not in js and "linkedin:'<path" not in js
    comms = js.split("function Communications(", 1)[1].split("\n  function ", 1)[0]
    assert comms.count("channelMark(") == 3
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const line = src.split('\n').filter(l => /const (CHANNEL_MARKS|channelMark) =/.test(l)).join('\n');
const ctx = {h:(type, props, ...kids) => ({type, props, kids}), icon:name => ({icon:name})};
vm.runInNewContext(line + '\nthis.mark=channelMark;', ctx);
assert.deepEqual(ctx.mark('linkedin').kids, ['in']);
assert.deepEqual(ctx.mark('x').kids, ['\u{1D54F}']);
assert.equal(ctx.mark('x').type, 'b');
assert.equal(ctx.mark('x').props['aria-hidden'], true);
assert.deepEqual(ctx.mark('facebook'), {icon:'facebook'});
assert.deepEqual(ctx.mark('instagram'), {icon:'instagram'});
"""
    subprocess.run(['node', '-e', script, str(PKG / "desktop" / "plugin.js")], check=True)


def test_communications_sits_at_the_foot_of_the_column():
    # Communications is not a project: a pinned footer apart from the project lists, with its
    # icon and the count of posts waiting for approval; it keeps the active state.
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert "['communications','Communications'" not in js
    foot = js.split("h('footer',{className:'rack-foot'}", 1)[1].split("function ", 1)[0]
    assert "icon('comms')" in foot and "'#liste/communications'" in foot and "aria-current" in foot and "strip-badge" in foot
    assert "p.status === 'draft' && !p.validated" in js
    css = js.split("const CSS_FOOT", 1)[1].split("`;", 1)[0]
    assert ".rack-foot{position:sticky;bottom:0" in css and "border-top:1px solid" in css


def test_new_thread_uses_the_public_sdk_and_hides_without_it():
    # « Nouveau thread » creates a session in the project folder through the plugin SDK
    # (host.request + host.openSession), never the raw window bridge, and renders nothing
    # when the host cannot open sessions or the project has no folder.
    js = (PKG / "desktop" / "plugin.js").read_text()
    block = js.split("async function openThread(", 1)[1].split("function ProjectGoal(", 1)[0]
    assert "host.request('session.create', {cwd:folder, cwd_explicit:true})" in block
    assert "host.openSession(" in block
    assert "if (!folder || !canOpenSessions()) return null;" in block
    assert "hermesDesktop" not in block
    assert "h(NewThread,{folder:" in js


def test_project_pane_shows_goal_recent_threads_and_new_card():
    # 3.5: the project page reads its goal from the API, lists the last 5 Desktop sessions of
    # the native project through the plugin SDK (hidden outside Desktop) and creates triage cards.
    js = (PKG / "desktop" / "plugin.js").read_text()
    threads = js.split("function RecentThreads(", 1)[1].split("function NewCardForm(", 1)[0]
    assert "host.request('projects.project_sessions', {project_id:projectId" in threads
    assert ".slice(0, 5)" in threads and "host.openSession(" in threads
    assert "if (!projectId || !canOpenSessions()) return null;" in threads
    assert "hermesDesktop" not in threads
    form = js.split("function NewCardForm(", 1)[1].split("function ProjectPane(", 1)[0]
    assert "API + 'projects/' + encodeURIComponent(slug) + '/card'" in form
    assert "goalUndefined:\"Objectif à définir\"" in js
    for part in ("h(ProjectGoal,{slug})", "h(RecentThreads,{projectId:native.id})", "h(NewCardForm,{slug,"):
        assert part in js


def test_since_last_visit_lives_in_local_storage():
    # 3.6: the last visit is kept by the page (plugin storage), moves on after 60 s on the page or
    # when it closes (never at opening), is sent as /overview?since=, and « Tout marquer comme vu »
    # moves it to the data on screen. The banner and the pills say only the kinds that changed.
    import shutil
    import subprocess

    import pytest
    js = (PKG / "desktop" / "plugin.js").read_text()
    body = js.split("function Body(", 1)[1].split("function Page(", 1)[0]
    assert "storage.get('lastVisit', 0)" in body and "const VISIT_DWELL = 60000;" in js
    assert "setTimeout(save, VISIT_DWELL)" in body and "'pagehide', save" in body
    assert "'&since=' + since.current" in body
    assert "visitSeen:'Tout marquer comme vu'" in js and "visitOnly:'Seulement ce qui a changé'" in js
    rack = js.split("function Rack(", 1)[1].split("function CommunicationDialog(", 1)[0]
    assert "pill(p)" in rack and "(!filtering || changed(p))" in rack
    # 3.7.2 « tasser »: the visit line sits in the column header (no box above the page), the « +N »
    # pill sits on the project's name line (no extra row), and the filter shares the legend line.
    assert "VisitBanner" not in body and "onSeen:markSeen" in body
    header = rack.split("className:'rack-header'", 1)[1].split("className:'strip strip-home'", 1)[0]
    assert "h(VisitLine,{data,visit,onSeen})" in header
    assert "h('span',{className:'strip-name'},h('strong',null,text(p.name)),pill(p))" in rack
    css = js.split("const CSS_VISIT = `", 1)[1].split("`;", 1)[0]
    assert ".visit-banner" not in css and "flex-basis:100%" not in css
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const block = src.split('  const changed = p =>')[1].split('  function visitLabel(')[0];
const fr = {visitDoneOne:'{count} livrée', visitDoneOther:'{count} livrées', visitMeOne:'{count} en attente de toi', visitMeOther:'{count} en attente de toi', visitBlockedOne:'{count} bloquée', visitBlockedOther:'{count} bloquées', visitNewOne:'{count} nouvelle', visitNewOther:'{count} nouvelles'};
const ctx = {plural:n => n > 1 ? 'Other' : 'One', t:(k, p) => fr[k].replace('{count}', p.count)};
vm.runInNewContext('const changed = p =>' + block + '\nthis.totals=visitTotals;this.parts=changeParts;this.changed=changed;', ctx);
const data = {projets:[{changes:{done:3, blocked:2, me:2, new:0, total:5}}, {}], autres:[{changes:{done:1, blocked:1, me:0, new:1, total:3}}]};
const totals = ctx.totals(data);
assert.deepEqual(JSON.parse(JSON.stringify(totals)), {done:4, me:2, blocked:1, new:1});
assert.equal(ctx.parts(totals), '4 livrées, 2 en attente de toi, 1 bloquée, 1 nouvelle');
assert.equal(ctx.parts({done:0, me:0, blocked:0, new:0}), '');
assert.equal(ctx.changed({}), 0);
"""
    subprocess.run(['node', '-e', script, str(PKG / "desktop" / "plugin.js")], check=True)


def test_discarded_posts_leave_the_review_count():
    js = (PKG / 'desktop' / 'plugin.js').read_text(encoding='utf-8')
    assert "communications/discard" in js and "action('restore'" in js
    assert "!p.discarded" in js.split('const comTodoCount', 1)[1].split('function useComTodo', 1)[0]  # foot badge
    assert js.count("pilotage-com-todo") == 3  # the open list refreshes the badge after each change
    assert "comDiscarded" in js and "comRestore" in js and "comDiscard" in js


def test_quick_search_wiring():
    js = (PKG / "desktop" / "plugin.js").read_text()
    # Cmd+K is the host palette's built-in key: Pilotage registers ⌥⌘K through the host registry
    # (rebindable) and one line in that palette, with a plain listener only on older clients.
    assert "defaults:['mod+alt+k']" in js and "sdk.KEYBINDS_AREA" in js and "sdk.PALETTE_AREA" in js
    assert "'mod+k'" not in js
    # Loupe at the top of the column, with the shortcut written on it.
    assert "className:'rack-search'" in js and "h('kbd',null,SEARCH_KEYS())" in js
    # Keyboard: arrows, Enter, Escape, results from the API.
    assert "API + 'search?q='" in js
    for key in ("'ArrowDown'", "'ArrowUp'", "'Enter'", "'Escape'"):
        assert key in js
    assert "role:'listbox'" in js and "'aria-activedescendant'" in js


def test_catalog_surfaces_only_sdk_doors_and_hermes_secrets():
    # 3.7.1 (catalog rules 8 and 11): the desktop page reaches the OS only through ctx.os,
    # never the raw window.hermesDesktop bridge, and the API reads its Cloudflare token
    # through Hermes's secret scope, not a .env read.
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert "hermesDesktop" not in js
    assert "os.openExternal(href)" in js and "os.writeClipboard(value)" in js
    api = (PKG / "dashboard" / "plugin_api.py").read_text()
    assert "from agent.secret_scope import get_secret" in api


def test_no_shipped_python_reads_credential_files():
    # Catalog review of 3.14.0 (rule 11): every Python file the install ships, not only the API,
    # gets secrets through Hermes. The KPI script that read ~/.hermes/.env and every profile's
    # state.db left the package in 3.17.1 (it is operator tooling, not plugin runtime).
    # The indicators read the sessions where Hermes says they are (persistence_assembly.store_location),
    # read-only and for no credential; README and docs/features.md say so.
    shipped = sorted(p for p in PKG.rglob("*.py") if not ({"tests", ".git", "__pycache__"} & set(p.relative_to(PKG).parts)))
    assert PKG / "dashboard" / "plugin_api.py" in shipped and PKG / "buffer_sync.py" in shipped
    for name in ("pr_" + "sync.py", "ago" + "ra_bridge.py"):
        assert PKG / name not in shipped
    for path in shipped:
        text = path.read_text()
        for needle in ("get_env_value", "load_dotenv", "dotenv_values", "'.env'", '".env"', "auth.json", "state.db"):
            assert needle not in text, f"{path.relative_to(PKG)} contains {needle}"
    # The one developer command: it embeds the scenes and never runs at a user's.
    assert {p.name for p in (PKG / "scripts").iterdir() if p.is_file()} == {"embed_factories.py", "factories.json"}


def test_catalog_platforms_match_the_locking_code():
    # Locking imports the platform-specific implementation only on that platform.
    yaml = (PKG / "plugin.yaml").read_text()
    assert re.search(r"^platforms: \[linux, macos, windows\]$", yaml, re.MULTILINE)
    lock = (PKG / "dashboard" / "pilotage_lock.py").read_text()
    assert "import fcntl" in lock and "import msvcrt" in lock


def test_discard_asks_for_confirmation_first():
    # Owner, 16/12 on 3.6.1: « OK mais il faudrait une pop up de confirmation ». Both « Écarter »
    # buttons (list row and post window) open the box; only its « Écarter » calls the API.
    # Escape / Annuler / a click outside close the box alone. « Remettre » stays one click.
    import shutil
    import subprocess

    import pytest
    js = (PKG / "desktop" / "plugin.js").read_text()
    comms = js.split("function Communications(", 1)[1].split("\n  function ", 1)[0]
    dialog = js.split("function CommunicationDialog(", 1)[1].split("\n  function ", 1)[0]
    assert "onClick:() => setConfirming(p)},icon('minus'),t('comDiscard'))" in comms
    assert "onClick:() => action('discard'" not in comms
    assert "action('restore',{post_id:p.id},p.id)" in comms
    assert "onClick:() => setConfirming(true)},icon('minus'),t('comDiscard'))" in dialog
    assert "h(ConfirmDiscard,{post,onCancel:() => setConfirming(false),onConfirm:discard})" in dialog
    assert "cancel:'Annuler'" in js and "cancel:'Cancel'" in js and 'comDiscardAsk:"Écarter ce post ?"' in js
    assert "window.confirm" not in js.split("function ConfirmDiscard(", 1)[1].split("\n  function ", 1)[0]
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const fragment = src.slice(src.indexOf('  function ConfirmDiscard('), src.indexOf('  function CommunicationDialog('));
const listeners = [];
let effect, focused = false;
const ctx = {
  h:(type, props, ...kids) => ({type, props:props || {}, kids:kids.filter(k => k !== false && k != null)}),
  useRef:v => ({current:v}), useEffect:fn => {effect = fn},
  t:k => k, text:s => s, icon:n => ({icon:n}), fmt:() => '20 déc.',
  window:{addEventListener:(type, fn, capture) => listeners.push({type, fn, capture}), removeEventListener:(type, fn) => { const i = listeners.findIndex(l => l.fn === fn); if (i >= 0) listeners.splice(i, 1); }},
};
vm.runInNewContext(src.slice(src.indexOf('  let pressedBackdrop = null;'), src.indexOf('  // A card title opens its sheet')) + fragment + '\nthis.Confirm=ConfirmDiscard;', ctx);
const calls = [];
const find = (node, pred) => !node || typeof node !== 'object' ? null : pred(node) ? node : (node.kids || []).reduce((hit, k) => hit || find(k, pred), null);
const tree = ctx.Confirm({post:{channel:'linkedin', project_name:'Orbit', hook:'Trois sacs, un voyage', due_at:'2026-12-20T08:00:00Z'},
  onCancel:() => calls.push('cancel'), onConfirm:() => calls.push('confirm')});
const box = tree.kids[0];
assert.equal(box.props.role, 'alertdialog');
assert(JSON.stringify(tree).includes('Trois sacs, un voyage') && JSON.stringify(tree).includes('LinkedIn · Orbit'));
const buttons = []; (function walk(n){ if (n && typeof n === 'object') { if (n.type === 'button') buttons.push(n); (n.kids || []).forEach(walk); } })(tree);
assert.deepEqual(buttons.map(b => b.kids.filter(k => typeof k === 'string').join('')), ['cancel', 'comDiscard']);
// The cancel button takes the focus, so Enter right after opening does not discard.
const tabListeners = new Set();
let restored = false;
box.ownerDocument = {
  activeElement:{isConnected:true, focus:() => { restored = true; }},
  addEventListener:(_, fn) => tabListeners.add(fn), removeEventListener:(_, fn) => tabListeners.delete(fn)
};
buttons[0].props.ref.current = {closest:() => box, focus:() => { focused = true; }};
const cleanup = effect();
assert(focused);
const esc = listeners.find(l => l.type === 'keydown');
assert.equal(esc.capture, true);
let stopped = false;
esc.fn({key:'Escape', preventDefault(){}, stopImmediatePropagation(){ stopped = true; }});
assert(stopped); assert.deepEqual(calls, ['cancel']);
esc.fn({key:'Enter', preventDefault(){}, stopImmediatePropagation(){ throw new Error('only Escape is caught'); }});
buttons[0].props.onClick(); assert.deepEqual(calls, ['cancel', 'cancel']);
const outside = {stopPropagation(){}}; outside.target = outside.currentTarget = 'overlay';
tree.props.onPointerDown(outside); tree.props.onClick(outside); assert.deepEqual(calls, ['cancel', 'cancel', 'cancel']);
tree.props.onPointerDown({target:'box', currentTarget:'overlay'}); tree.props.onClick(outside); assert.equal(calls.length, 3);
tree.props.onClick({stopPropagation(){}, target:'box', currentTarget:'overlay'}); assert.equal(calls.length, 3);
buttons[1].props.onClick(); assert.deepEqual(calls, ['cancel', 'cancel', 'cancel', 'confirm']);
assert.equal(tabListeners.size, 1);
cleanup(); assert.equal(listeners.length, 0);
assert.equal(tabListeners.size, 0); assert(restored);
"""
    subprocess.run(['node', '-e', script, str(PKG / "desktop" / "plugin.js")], check=True)

def test_page_fills_the_pane_without_wide_margins():
    # 3.8.1: « padding beaucoup trop grand en bas et sur les côtés ». The page reaches the bottom of the
    # host pane, uses its full width, and keeps at most 24 px under the last block.
    js = (PKG / "desktop" / "plugin.js").read_text()
    css = (PKG / "dashboard" / "dist" / "style.css").read_text()
    assert '100% - 78px' not in js
    assert re.search(r"\.pilotage \.shell\{display:grid;grid-template-columns:320px minmax\(0,1fr\)\}", js)
    pane = re.search(r"\.pilotage \.pane\{min-width:0;padding:(\d+)px (\d+)px (\d+)px\}", js)
    assert pane and int(pane.group(2)) <= 20 and int(pane.group(3)) <= 24
    assert not re.search(r"padding:[^;}]* 96px", js)
    wrap = re.search(r"\.pilotage \.wrap\{([^}]*)\}", css).group(1)
    assert 'max-width' not in wrap and '64px' not in wrap


def test_waiting_here_puts_the_card_number_beside_the_title():
    # 3.8.2: « le code du ticket peut aller à droite du bloc pour gagner de l'espace vertical ».
    # On the project page the card number leaves its own line: it sits at the right of the « since … » line,
    # so the title keeps the full width (a 390 px phone squeezed it when the number sat beside the title).
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert ".pilotage .card-id:not(.sheet-number-copy)>span" in js
    sheet = js.split('function CardSheet(', 1)[1].split('\n  function ', 1)[0]
    assert "h(CopyButton,{value:item.task_id" in sheet
    assert "className:'sheet-head-row'" in sheet


def test_empty_reply_field_answers_ok_in_one_click():
    # Owner, 18/12 (choice A): the reply field stays visible; empty and without an image, its send button
    # reads « OK » and one click comments « OK » and unblocks the card. Text or an image brings the arrow back.
    import shutil
    import subprocess

    import pytest
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const start = src.indexOf('  function Composer('), end = src.indexOf('  function Row(');  // useImages sits in between
assert(start > 0 && end > start);
let slots = [], i = 0;
const useState = init => { const k = i++; if (!(k in slots)) slots[k] = typeof init === 'function' ? init() : init; return [slots[k], v => { slots[k] = v; }]; };
const useRef = init => { const k = i++; if (!(k in slots)) slots[k] = {current:init}; return [slots[k]][0]; };
const useDraft = () => { const [v, s] = useState(''); return [v, s, () => s('')]; };
const ctx = {useState, useRef, useDraft, useEffect:() => {}, useVoice:()=>({active:false}), config:{modules:{requests:false}}, keptImages:new Map(), pendingImages:new Map(), t:k => k, icon:n => ({icon:n}), Array, Promise, String, Math,
  h:(type, props, ...kids) => ({type, props:props || {}, kids})};
vm.runInNewContext(src.slice(start, end) + '\nthis.Composer = Composer;', ctx);
const sent = [];
let resolveSend;
const props = {busy:false, placeholder:'p', onSend:(text, images) => { sent.push([text, images]); return new Promise(r => { resolveSend = r; }); }};
const render = () => { i = 0; return ctx.Composer(props); };
const find = (node, pred) => { if (!node || typeof node !== 'object') return null; if (pred(node)) return node;
  for (const kid of node.kids || []) { const f = find(kid, pred); if (f) return f; } return null; };
const sendButton = tree => find(tree, n => n.type === 'button' && /composer-send/.test(n.props.className || ''));
(async () => {
  // Empty field: « OK », enabled, labelled as the one-click answer.
  let b = sendButton(render());
  assert.deepEqual(b.kids, ['OK']);
  assert.equal(b.props['aria-label'], 'replyOk');
  assert(/composer-ok/.test(b.props.className));
  assert.equal(b.props.disabled, false);
  // Two fast clicks send one « OK » only.
  const first = b.props.onClick(); b.props.onClick(); sendButton(render()).props.onClick();
  assert.deepEqual(sent, [['OK', []]]);
  resolveSend(true); await first;
  // Typed text: the arrow comes back and sends the text as before.
  const area = find(render(), n => n.type === 'textarea');
  area.props.onChange({target:{value:'Vas-y', style:{}, scrollHeight:20}});
  b = sendButton(render());
  assert.deepEqual(b.kids, [{icon:'send-arrow'}]);
  assert.equal(b.props['aria-label'], 'sendUnblock');
  const second = b.props.onClick(); resolveSend(true); await second;
  assert.deepEqual(sent[1], ['Vas-y', []]);
  // Spaces only still count as empty: « OK ».
  find(render(), n => n.type === 'textarea').props.onChange({target:{value:'   ', style:{}, scrollHeight:20}});
  assert.deepEqual(sendButton(render()).kids, ['OK']);
  find(render(), n => n.type === 'textarea').props.onChange({target:{value:'', style:{}, scrollHeight:20}});
  // An image without text: the arrow, and the image goes with an empty text.
  // Hook slots after the draft: useImages' `images` state (1), then its refs fileInput (4) and imageRef (5, filled by addFiles).
  const picked = [{name:'a.png', type:'image/png', data:'QQ==', preview:'data:'}];
  assert(Array.isArray(slots[1]) && Array.isArray(slots[5].current));
  slots[1] = picked; slots[5].current = picked;
  b = sendButton(render());
  assert.deepEqual(b.kids, [{icon:'send-arrow'}]);
  const third = b.props.onClick(); resolveSend(true); await third;
  assert.deepEqual(sent[2], ['', [{name:'a.png', type:'image/png', data:'QQ=='}]]);
  // While a reply is sending, « OK » is disabled.
  props.busy = true;
  assert.equal(sendButton(render()).props.disabled, true);
  assert.equal(sent.length, 3);
})().catch(e => { console.error(e); process.exit(1); });
"""
    subprocess.run(['node', '-e', script, str(PKG / 'desktop' / 'plugin.js')], check=True)
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    assert "replyOk:'Reply OK and unblock'" in js
    assert "replyOk:'Répondre OK et débloquer'" in js

def test_request_button_floats_on_every_page():
    # 3.10.1: « Le module de feedback doit redevenir flottant, là j'ai du scroller pour le chercher ».
    # Since 3.3 every project page lists its Communications, and a 2.2 rule made the button static
    # (at the very bottom of the page) whenever that list was on screen.
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert ".pilotage .ask-fab{position:fixed;right:18px;bottom:18px" in js
    assert not re.search(r"\.ask-fab\{[^}]*position:static", js)
    # Room under the last block so the button never hides it, and above the phone's pinned footer.
    assert ".pilotage:has(.ask-fab) .pane{padding-bottom:76px}" in js
    assert "className:'strip strip-foot ask-mobile'" in js
    assert "@media(max-width:599px)" in js
    assert "pilotage-open-request" in js


def test_web_addresses_in_card_texts_are_links():
    # Owner, 19/12 on 3.9.0: « Les liens qui s'affichent dans Pilotage devraient être cliquables, même dans
    # la pop up de ticket kanban ». A URL becomes a link (trailing punctuation stays text); inside a card
    # title that opens the sheet, a click on the link opens the link, not the sheet.
    import shutil
    import subprocess

    import pytest
    js = (PKG / "desktop" / "plugin.js").read_text()
    sheet = js.split("function CardSheet(", 1)[1].split("\n  function ", 1)[0]
    assert "richBody(card.body || '')" in sheet and "richBody(c.body)" in sheet
    row = js.split("function Row(", 1)[1].split("\n  function ", 1)[0]
    assert "...linked(item.question)" in row
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const start = src.indexOf('  // Web addresses in card texts');
const fragment = src.slice(start, src.indexOf('  // A status word always'));
const rich = src.slice(src.indexOf('  const RICH = '), src.indexOf('  const bytes = '));
const opened = [];
const ctx = {CopyButton:()=>{}, snapshot:{get:()=>null,set:()=>{}}, h:(type, props, ...kids) => ({type, props:props || {}, kids:kids.filter(k => k !== false && k != null)}), text:s => s, t:k => k};
vm.runInNewContext(fragment + rich + '\nthis.linked=linked;this.cardLink=cardLink;this.rich=rich;this.richBody=richBody;this.setOpener=f=>{cardOpener=f};', ctx);
ctx.setOpener(item => opened.push(item.title));
const flat = parts => parts.reduce((out, p) => typeof p === 'string' && typeof out[out.length - 1] === 'string' && !out.link ? (out[out.length - 1] += p, out) : (out.push(typeof p === 'string' ? p : p.type + '[' + p.props.href + ']'), out.link = typeof p !== 'string', out), []).slice();
assert.deepEqual(flat(ctx.linked('Ouvrir https://lumen.example.com/ (ordi ou téléphone).')), ['Ouvrir ', 'a[https://lumen.example.com/]', ' (ordi ou téléphone).']);
assert.deepEqual(flat(ctx.linked('en ligne sur https://www.example.com/sites-vitrines : « T’as »')), ['en ligne sur ', 'a[https://www.example.com/sites-vitrines]', ' : « T’as »']);
assert.deepEqual(flat(ctx.linked('(voir https://a.io/b).')), ['(voir ', 'a[https://a.io/b]', ').']);
assert.deepEqual(flat(ctx.linked('https://fr.wikipedia.org/wiki/Foo_(bar), fin')), ['a[https://fr.wikipedia.org/wiki/Foo_(bar)]', ', fin']);
assert.deepEqual(flat(ctx.linked('pas de lien, javascript:alert(1) ni ftp://x')), ['pas de lien, javascript:alert(1) ni ftp://x']);
const a = ctx.linked('https://a.io')[0];
assert.equal(a.props.target, '_blank'); assert(/noopener/.test(a.props.rel)); assert.deepEqual(a.kids, ['https://a.io']);
let stopped = false; a.props.onClick({stopPropagation(){ stopped = true; }}); assert(stopped);
// Bold and code keep their marks, with their URLs linked too.
const r = ctx.rich('**Voir** `curl -s https://x.io/version.txt` puis https://y.io.');
assert.deepEqual(r.slice(0, 3).map(k => typeof k === 'string' ? k : k.type), ['strong', ' ', 'code']);
assert.deepEqual(flat(r[2].kids), ['curl -s ', 'a[https://x.io/version.txt]']);
assert.deepEqual(flat(r.slice(3)), [' puis ', 'a[https://y.io]', '.']);
assert.equal(new Set(r.filter(k => typeof k !== 'string').map(k => k.props.key)).size, 3);
// 3.19: a card body reads as fields (« le corps du ticket est illisible […] pas assez de contraste entre les catégories »).
const body = ctx.richBody('**Next action:** Ouvrir https://a.io.\n\n**Outcome:** Une fiche lisible.\n\n**Steps:**\n1. Aérer `le corps`.\n2. Zoomer.\n\n**Done when:** Captures.\n- 1280\n- 390\n> citée\n**request_images**');
assert.deepEqual(body.map(f => f.kids[0] && f.kids[0].kids[0]), ['Next action', 'Outcome', 'Steps', 'Done when']);
assert.deepEqual(flat(body[0].kids[1].kids), ['Ouvrir ', 'a[https://a.io]', '.']);
assert.equal(body[2].kids[1].type, 'ol'); assert.equal(body[2].kids[1].kids.length, 2);
assert.equal(body[2].kids[1].kids[0].kids[1].type, 'code');
assert.deepEqual(body[3].kids.slice(1).map(b => b.type), ['p', 'ul', 'blockquote', 'p']);
assert.equal(body[3].kids[4].kids[0].type, 'strong');
assert.equal(ctx.richBody('Sans champ\nsur deux lignes').length, 1);
assert.equal(ctx.richBody('').length, 0);
// Fences keep their content verbatim, not parsed as fields, lists, links or HTML.
const fenced = ctx.richBody('Before\r\n```sh\r\n  <script>\r\n**Label:**  x\r\n\r\n```\r\nAfter');
const code = fenced[0].kids.find(x => x.props && x.props.className === 'rich-code');
assert(code, 'fenced block rendered');
assert.equal(code.kids[0].kids[0].kids[0], '  <script>\r\n**Label:**  x\r\n\r\n');
assert.equal(code.kids[1].props.value, '  <script>\r\n**Label:**  x\r\n\r\n');
assert.equal(fenced[0].kids[2].kids[0], 'After');
const blocks = ctx.richBody('````js\n```\ninside\n````\n~~~\nx\n~~~\n```\nunfinished');
assert.deepEqual(blocks[0].kids.map(b => b.kids[1].props.value), ['```\ninside\n', 'x\n', 'unfinished']);
// A title without a URL stays a plain button; with one it is a button-like span holding the link.
assert.equal(ctx.cardLink({board:'b', task_id:'t'}, 'Sans lien').type, 'button');
const title = ctx.cardLink({board:'b', task_id:'t'}, 'Livré sur https://a.io');
assert.equal(title.type, 'span'); assert.equal(title.props.role, 'button'); assert.equal(title.props.tabIndex, 0);
assert.equal(title.kids[1].type, 'a');
title.props.onClick(); assert.deepEqual(opened, ['Livré sur https://a.io']);
const self = {key:'Enter', preventDefault(){}}; self.target = self.currentTarget = 'span';
title.props.onKeyDown(self); assert.equal(opened.length, 2);
title.props.onKeyDown({key:'Enter', target:'a', currentTarget:'span', preventDefault(){ throw new Error('the link handles its own Enter'); }});
assert.equal(opened.length, 2);
assert.equal(ctx.cardLink({}, 'Hors carte https://a.io').kids[1].type, 'a');
"""
    subprocess.run(['node', '-e', script, str(PKG / "desktop" / "plugin.js")], check=True)


def test_card_sheet_has_the_reply_field_when_the_card_waits():
    # Owner, 19/12: « Et remets aussi dans la pop up, l'input pour répondre ». A blocked card's sheet carries
    # the same composer as the card row (text + images, « Envoyer et débloquer ») under its comments; the
    # The reply is held briefly; the sheet closes while the global toast offers undo.
    js = (PKG / "desktop" / "plugin.js").read_text()
    sheet = js.split("function CardSheet(", 1)[1].split("\n  function ", 1)[0]
    assert "card.status === 'blocked' ? h('div',{className:'sheet-reply'}" in sheet
    assert "h(Composer,{onSend:reply,busy,draft:replyKey" in sheet
    assert "outbox.hold({...item,title:card.title,fromSheet:true},value,images,quick?'ok':'text')" in sheet
    assert "if (result === 'held') close();" in sheet
    assert "placeholder:t('replyPlaceholder')" in sheet and "replyEntry.phase === 'sent'" in sheet
    assert "h(ReplyStatus,{entry:replyEntry,outbox})" in sheet
    assert "item:sheet,close:closeSheet,onChanged:reload" in js
    assert "The 3.8 reply field stays on the card row, not here." not in js


def test_fields_keep_their_draft_across_a_reload():
    # Owner, 19/12: « une mise à jour est arrivée, la page s'est rechargée et j'ai perdu ce que j'écrivais.
    # Possible de garder le contenu des input en cours sans impacter les perfs ? » Each text field keeps its
    # draft in localStorage (written 300 ms after the last keystroke or when the page hides), restored at
    # mount, removed once sent; a value equal to its starting text (a post) is no draft.
    import shutil
    import subprocess

    import pytest
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    for wired in ("useDraft(cardDraft('abandon',item))", "key = cardDraft('reply',item)", "useDraft('request' + suffix)",
                  "useDraft('post:' + post.id, expected)", "useDraft('card-title:' + slug)", "useDraft('card-text:' + slug)"):
        assert wired in js, wired
    assert 'draft:replyKey' in js and 'draft:key' in js  # sheet, next-up card and row
    assert "draftSweep();" in js.split("register(ctx) {", 1)[1]
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const start = src.indexOf("  const DRAFT = 'pilotage:draft:'"), end = src.indexOf('  function Composer(');
assert(start > 0 && end > start);
const store = new Map(), writes = [];
const localStorage = {getItem:k => store.has(k) ? store.get(k) : null, setItem:(k, v) => { writes.push(k); store.set(k, String(v)); },
  removeItem:k => store.delete(k), key:n => [...store.keys()][n], get length() { return store.size; }};
const listeners = {};
const on = (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); }, off = (type, fn) => { listeners[type] = (listeners[type] || []).filter(f => f !== fn); };
const timers = [];
let slots = [], i = 0, effects = [], cleanups = [];
const useState = init => { const k = i++; if (!(k in slots)) slots[k] = typeof init === 'function' ? init() : init; return [slots[k], v => { slots[k] = v; }]; };
const useRef = init => { const k = i++; if (!(k in slots)) slots[k] = {current:init}; return slots[k]; };
const useCallback = fn => { const k = i++; if (!(k in slots)) slots[k] = fn; return slots[k]; };
const useEffect = fn => { const k = i++; if (!(k in slots)) { slots[k] = true; effects.push(fn); } };
const ctx = {useState, useRef, useCallback, useEffect, localStorage, JSON, Date, Object, String,
  window:{addEventListener:on, removeEventListener:off}, document:{visibilityState:'visible', addEventListener:on, removeEventListener:off},
  setTimeout:fn => { timers.push(fn); return timers.length; }, clearTimeout:id => { if (id) timers[id - 1] = null; }};
vm.runInNewContext(src.slice(start, end) + '\nthis.useDraft = useDraft; this.draftRead = draftRead; this.draftSweep = draftSweep;', ctx);
const mount = () => { slots = []; effects = []; i = 0; };
const run = (key, initial) => { i = 0; const r = ctx.useDraft(key, initial); effects.splice(0).forEach(fn => cleanups.push(fn())); return r; };
const tick = () => timers.splice(0).forEach(fn => fn && fn());
// Typing writes nothing per keystroke; one write 300 ms after the last one.
mount(); let [v, set, clear] = run('reply:b:t1');
assert.equal(v, '');
set('Bon'); set('Bonjour'); set('Bonjour, vas-y');
assert.equal(writes.length, 0);
tick(); assert.equal(writes.length, 1);
// Reload: a new mount reads the draft back.
mount(); [v, set, clear] = run('reply:b:t1');
assert.equal(v, 'Bonjour, vas-y');
// A reload before the 300 ms: pagehide writes the pending text.
set('Bonjour, vas-y !'); listeners.pagehide.forEach(fn => fn());
mount(); assert.equal(run('reply:b:t1')[0], 'Bonjour, vas-y !');
// Sent: clear empties the field and forgets the draft.
[v, set, clear] = run('reply:b:t1'); clear();
mount(); assert.equal(run('reply:b:t1')[0], '');
assert(!store.has('pilotage:draft:reply:b:t1'));
// Each card keeps its own draft.
mount(); [v, set] = run('reply:b:t2'); set('autre'); tick();
mount(); assert.equal(run('reply:b:t1')[0], ''); mount(); assert.equal(run('reply:b:t2')[0], 'autre');
// Same component, new card (deck slot): it shows that card's draft, not the previous text.
mount(); [v, set] = run('reply:b:t3'); set('pour t3');
assert.equal(run('reply:b:t2')[0], 'autre'); assert.equal(JSON.parse(store.get('pilotage:draft:reply:b:t3')).v, 'pour t3');
// A post edited back to its own text is no draft; spaces only are no draft.
mount(); [v, set] = run('post:p1', 'Texte du post'); assert.equal(v, 'Texte du post');
set('Texte du post modifié'); tick(); assert(store.has('pilotage:draft:post:p1'));
set('Texte du post'); tick(); assert(!store.has('pilotage:draft:post:p1'));
mount(); [v, set] = run('request'); set('   '); tick(); assert(!store.has('pilotage:draft:request'));
// Old drafts go: older than 14 days at read time or at the sweep.
store.set('pilotage:draft:old', JSON.stringify({v:'vieux', at:Date.now() - 15 * 864e5}));
store.set('pilotage:draft:keep', JSON.stringify({v:'récent', at:Date.now()}));
store.set('pilotage:config', '{}');
ctx.draftSweep();
assert(!store.has('pilotage:draft:old') && store.has('pilotage:draft:keep') && store.has('pilotage:config'));
// Unmount with a pending write flushes it.
mount(); [v, set] = run('card-title:x'); set('Titre'); cleanups.splice(0).forEach(fn => fn && fn());
assert.equal(ctx.draftRead('card-title:x'), 'Titre');
"""
    subprocess.run(['node', '-e', script, str(PKG / 'desktop' / 'plugin.js')], check=True)


def test_text_can_be_highlighted_and_copied():
    # Owner, 19/12 on 3.11.0: « J'arrive pas à surligner du texte pour copier tes propositions dans la pop up
    # de kanban ». The Hermes app sets user-select:none on its body; Pilotage opts its own text back in, and a
    # selection dragged out of a popup and released on the backdrop does not close that popup.
    import shutil
    import subprocess

    import pytest
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert ".pilotage-scroll,.pilotage-scroll *{-webkit-user-select:text;user-select:text}" in js
    assert "document.body.style.userSelect" not in js
    for overlay in ("'comms-overlay'", "'history-overlay'", "'comms-overlay qs-overlay'"):
        assert overlay + "},backdrop(" in js
    assert "backdrop(onCancel)" in js
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const ctx = {};
vm.runInNewContext(src.slice(src.indexOf('  let pressedBackdrop = null;'), src.indexOf('  // A card title opens its sheet')) + '\nthis.backdrop=backdrop;', ctx);
let closed = 0;
const b = ctx.backdrop(() => closed++), overlay = {}, panel = {};
const press = target => b.onPointerDown({target, currentTarget:overlay});
const click = target => b.onClick({target, currentTarget:overlay});
press(panel); click(overlay); assert.equal(closed, 0, 'selection dragged out of the panel closed it');
press(overlay); click(overlay); assert.equal(closed, 1, 'a click outside no longer closes');
press(overlay); click(panel); assert.equal(closed, 1);
click(overlay); assert.equal(closed, 1, 'a click with no press on the backdrop closed it');
"""
    out = subprocess.run(['node', '-e', script, str(PKG / "desktop" / "plugin.js")], capture_output=True, check=False, text=True)
    assert out.returncode == 0, out.stderr


def test_checkpoint_tabs_keyboard_pattern():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    for token in ("role:'tablist'", "role:'tab'", "role:'tabpanel'", "'aria-selected'", "'aria-controls'", "'aria-labelledby'", "'ArrowRight'", "'ArrowLeft'", "'Home'", "'End'"):
        assert token in js


def test_expanded_triage_detail_has_row_aligned_padding():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    triage = js.split('function TriageList(', 1)[1].split('\n  function ', 1)[0]
    assert "className:'triage-entry'" in triage
    assert "h(Row,{item:i,triage:true" in triage
    assert '.pilotage .triage-entry .ask{margin:0;padding:12px 14px;border-radius:var(--r-card)}' in js


def test_triage_prefix_grouping():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    assert 'function groupTriage(' in js
    import subprocess
    script = r"""
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const code=src.split('  function groupTriage(')[1].split('  function TriageList(')[0];
const ctx={}; vm.runInNewContext('function groupTriage('+code+'; this.groupTriage=groupTriage;',ctx);
const items=[{idea:'Valider l’objectif A'}, {idea:'Autre sujet'}, {idea:"VALIDER l'objectif B"}, {idea:'valider l’objectif C'}, {idea:'Deux seuls A'}, {idea:'deux seuls B'}];
const g=ctx.groupTriage(items); assert.equal(g.length,4); assert.equal(g[0].items.length,3); assert.equal(g[0].items[2].idea,items[3].idea); assert.equal(g[1].items[0].idea,items[1].idea);
"""
    subprocess.run(['node', '-e', script, str(PKG / 'desktop' / 'plugin.js')], check=True)


def test_a_failed_read_is_said_not_shown_as_empty():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    assert 'function ReadFailed(' in js
    component = js.split('function ReadFailed(')[1].split('\n  function ', 1)[0]
    assert "role:'alert'" in component and 'retry' in component
    goal = js.split('function ProjectGoal(')[1].split('\n  function ', 1)[0]
    assert '() => live && setGoal(null)' not in goal
    for token in ('Lecture impossible', 'Could not read', 'Réessayer', 'Retry', 'Lecture de l’objectif…', 'Reading the objective…', 'L’objectif de ce projet n’a pas pu être lu.', 'This project’s objective could not be read.', 'Lecture impossible. Vérifie la connexion.', 'Could not read. Check the connection.'):
        assert token in js
    assert 'Failed to fetch' in js.split('function readError(')[1].split('\n  function ', 1)[0]


def test_every_reply_can_be_undone_for_five_seconds():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    for token in ('UNDO_MS = 5000', "role:'status'", "addEventListener('pagehide'", "addEventListener('visibilitychange'", 'Envoi de ta réponse dans {count} s', 'Sending your reply in {count} s', 'Annuler', 'Undo'):
        assert token in js
    assert 'function useOutbox(' in js and 'function ReplyStatus(' in js


def test_figures_disclosure_and_empty_board_translations():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    for token in ('Comment c’est calculé', 'How it is calculated', 'Rien de mesuré pour l’instant.', 'Nothing measured yet.', 'Rien de mesuré sur {count} produits.', 'Nothing measured across {count} products.'):
        assert token in js
    assert "className:'figures-how'" in js


def test_shipped_python_stays_on_the_public_plugin_api():
    shipped = [p for p in PKG.rglob('*.py') if not ({'tests', '.git', '__pycache__'} & set(p.relative_to(PKG).parts))]
    popen = []
    for path in shipped:
        text = path.read_text()
        for needle in ('hermes_bootstrap', 'run_agent', 'tools.mcp', 'from tools', 'runtime_provider', 'project_meta'):
            assert needle not in text, f'{path.relative_to(PKG)} contains {needle}'
        if path.name != 'pilotage_config.py':
            assert not re.search(r"(environ|getenv)[^\n]*HERMES_HOME", text), path.name
        popen += [path.name] * text.count('Popen(')
    assert sorted(popen) == ['pilotage_indicators.py', 'pilotage_release.py']


def test_page_asks_for_a_sync_through_the_plugin_request():
    import shutil
    import subprocess

    import pytest
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    assert "communications/sync'" not in js
    assert "if (path === 'move' || path === 'channel') setSyncMessage(await requestSync() ? '' : t('comSyncLater'));" in js
    assert 'setLater(!await requestSync())' in js
    assert "comSyncLater:\"The sync could not start now." in js and 'comSyncLater:"Synchronisation impossible' in js
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const code = src.slice(src.indexOf('  async function requestSync('), src.indexOf('  let syncAskedAt'));
const ask = context => { vm.runInNewContext(code + '\nthis.ask = requestSync;', context); return context.ask(); };
(async () => {
  const calls = [];
  assert.equal(await ask({host:{request:async (...a) => { calls.push(a); return {started:false}; }}}), true);
  assert.equal(JSON.stringify(calls), JSON.stringify([['plugin.pilotage.communications.sync', {}]]));
  assert.equal(await ask({host:{request:async () => { throw new Error('unknown method'); }}}), false);
  assert.equal(await ask({host:{}}), false);
  assert.equal(await ask({}), false);
})().catch(e => { console.error(e); process.exit(1); });
"""
    subprocess.run(['node', '-e', script, str(PKG / 'desktop' / 'plugin.js')], check=True)


def test_german_locale_matches_the_source_keys():
    import importlib.util

    def block(text, lang):
        return '{' + text.split(f"\n    {lang}: {{", 1)[1].split("\n    }", 1)[0]

    def keys_and_placeholders(text, lang):
        pattern = re.compile(r"""(?:^|[,{]\s*)(?:"(\w+)"|(\w+))\s*:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")""")
        pairs = [(m.group(1) or m.group(2), m.group(3) if m.group(3) is not None else m.group(4))
                 for m in pattern.finditer(block(text, lang))]
        assert pairs and all(value for _, value in pairs), lang
        return {key: sorted(re.findall(r"\{\w+\}", value)) for key, value in pairs}

    for file in ('desktop/plugin.js', 'dashboard/dist/index.js'):
        text = (PKG / file).read_text()
        source, german = keys_and_placeholders(text, 'en'), keys_and_placeholders(text, 'de')
        assert set(german) == set(source), file
        assert all(german[key] == source[key] for key in source), file

    spec = importlib.util.spec_from_file_location('pilotage_messages_de', PKG / 'dashboard/pilotage_messages.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    source, german = module.MESSAGES['en'], module.MESSAGES['de']
    assert set(german) == set(source)
    assert all(sorted(re.findall(r'\{\w+\}', german[key])) == sorted(re.findall(r'\{\w+\}', source[key])) for key in source)
    assert all(german.values())
