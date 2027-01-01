import subprocess
from pathlib import Path

from hermes_cli import kanban_db as kb
from hermes_cli import kanban_db_connect as kbc
from hermes_cli import projects_db


def test_projects_picker(env):
    client, _ = env
    with projects_db.connect_closing() as conn:
        projects_db.create_project(conn, name='Alpha', slug='alpha')
    response = client.get('/projects')
    assert response.status_code == 200
    assert response.json() == {'projects': [{'slug': 'alpha', 'name': 'Alpha'}, {'slug': 'recipe-box', 'name': 'Recipe Box'}]}
    assert response.json()['projects'] == [{k: p[k] for k in ('slug', 'name')} for p in client.get('/overview').json()['projects']]


def test_feedback_page_heading(env):
    client, _ = env
    from hermes_cli.kanban_db_boards import create_board
    create_board('work')
    for page, heading in [(' x?y=1  ', 'page x?y=1'), (None, 'formulaire Pilotage'), ('  ', 'formulaire Pilotage')]:
        response = client.post('/feedback', json={'text': 'A request', 'page': page})
        assert response.status_code == 200, response.text
        with kbc.connect_closing(board='work') as conn:
            assert f'**Demande de Alex ({heading}) :**' in kb.get_task(conn, response.json()['task_id']).body
    assert client.post('/feedback', json={'text': 'x', 'page': 'x' * 501}).status_code == 422


def test_ask_home_and_page():
    script = r"""
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const code=src.slice(src.indexOf('  function Ask('),src.indexOf('  const metrics ='));
let slots=[],i=0,calls=[];
const useState=init=>{const k=i++;if(!(k in slots))slots[k]=typeof init==='function'?init():init;return [slots[k],v=>{slots[k]=v}];};
const useDraft=(key,initial='')=>{const [v,set]=useState(initial);return [v,set,()=>set(initial)]};
const ProjectPicker=()=>{};
const ctx={useState,useDraft,useRef:v=>({current:v}),useEffect:()=>{},ProjectPicker,useVoice:()=>({state:'idle',cancel(){}}),useImages:()=>({payload:()=>[],clear(){},zone:{}}),
 h:(type,props,...kids)=>({type,props:props||{},kids:kids.flat().filter(x=>x!=null&&x!==false)}),t:k=>k,text:s=>s,button:(label,fn)=>({type:'button',props:{onClick:fn},kids:[label]}),cardId:()=>null,API:'/',readError:e=>e.message,SDK:{fetchJSON:async(u,o)=>{calls.push(JSON.parse(o.body));return {}}}};
vm.runInNewContext(code+'\nthis.Ask=Ask;',ctx);
const all=(n,p)=>!n||typeof n!=='object'?[]:[...(p(n)?[n]:[]),...(n.kids||[]).flatMap(x=>all(x,p))];
const one=(n,p)=>{const a=all(n,p);assert(a.length);return a[0]};
async function run(props,expected){slots=[];const render=()=>{i=0;return ctx.Ask({projects:[{slug:'alpha',name:'Alpha'},{slug:'beta',name:'Beta'}],reload:async()=>{},...props})};
 let tree=render();one(tree,n=>n.props['aria-expanded']!==undefined).props.onClick();tree=render();
 assert.equal(one(tree,n=>n.type===ProjectPicker).props.selected[0],expected||'');
 one(tree,n=>n.type==='textarea').props.onChange({target:{value:'Please help'}});tree=render();
 await one(tree,n=>n.type==='button'&&n.kids[0]==='send').props.onClick();tree=render();
 assert.equal(calls.at(-1).project,expected);assert.equal(calls.at(-1).page,props.page?.());
 one(tree,n=>n.type==='button'&&n.kids[0]==='another').props.onClick();tree=render();
 assert.equal(one(tree,n=>n.type===ProjectPicker).props.selected[0],expected||'');
}
(async()=>{await run({home:'alpha',page:()=> 'x?y=1'},'alpha');await run({},null)})().catch(e=>{console.error(e);process.exit(1)});
"""
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)


def test_request_form_loading_and_unmount():
    script = r"""
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const code=src.slice(src.indexOf('  function Ask('),src.indexOf('  const metrics ='));
let state=null, effect, cleanup, pending, writes;
const ctx={useState:()=>[state,v=>{state=v;writes++}],useEffect:fn=>{effect=fn},API:'/',config:null,normalizeConfig:x=>x,
 localStorage:{setItem(){}},location:{hash:'#/example',pathname:'/fallback'},
 h:(type,props,...kids)=>({type,props,kids}),SDK:{fetchJSON:url=>new Promise((resolve,reject)=>pending[url]={resolve,reject})}};
vm.runInNewContext(code+'\nthis.RequestForm=RequestForm;',ctx);
const mount=()=>{state=null;writes=0;pending={};assert.equal(ctx.RequestForm({project:'alpha'}),null);cleanup=effect();assert.deepEqual(Object.keys(pending).sort(),['/config','/projects'])};
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 mount();pending['/config'].resolve({modules:{requests:true}});pending['/projects'].resolve({projects:[{slug:'alpha'}]});await tick();
 let tree=ctx.RequestForm({project:'alpha'});assert.equal(tree.kids[0].props.home,'alpha');assert.equal(tree.kids[0].props.page(),'/example');
 assert.equal(ctx.RequestForm({project:'other'}).kids[0].props.home,'');cleanup();
 mount();pending['/config'].resolve({modules:{requests:false}});pending['/projects'].resolve({projects:[]});await tick();assert.equal(ctx.RequestForm({project:'alpha'}),null);cleanup();
 mount();pending['/config'].reject(Error('offline'));pending['/projects'].resolve({projects:[]});await tick();assert.equal(ctx.RequestForm({project:'alpha'}),null);cleanup();
 mount();cleanup();pending['/config'].resolve({modules:{requests:true}});pending['/projects'].resolve({projects:[]});await tick();assert.equal(writes,0);
})().catch(e=>{console.error(e);process.exit(1)});
"""
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)
