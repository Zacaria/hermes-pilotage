import base64
import os
import subprocess
import sys
import types
from pathlib import Path

import pytest
import yaml


def test_transcribe(env, monkeypatch):
    client, _ = env
    paths = []
    def transcribe(path):
        paths.append(Path(path))
        assert paths[-1].read_bytes() == b'audio'
        return {'success': True, 'transcript': ' hello ', 'error': None}
    speech = types.ModuleType('speech'); speech.__path__ = []
    voice = types.ModuleType('speech.voice'); voice.__path__ = []
    mode = types.ModuleType('speech.voice.mode'); mode.transcribe_recording = transcribe
    for name, module in [('speech', speech), ('speech.voice', voice), ('speech.voice.mode', mode)]:
        monkeypatch.setitem(sys.modules, name, module)
    payload = {'type': 'audio/webm;codecs=opus', 'data': base64.b64encode(b'audio').decode()}
    response = client.post('/transcribe', json=payload)
    assert response.status_code == 200 and response.json() == {'text': 'hello'}
    assert not paths[0].exists()
    assert client.post('/transcribe', json={**payload, 'type': 'text/plain'}).status_code == 400
    assert client.post('/transcribe', json={**payload, 'data': '%%%'}).status_code == 400
    mode.transcribe_recording = lambda path: {'success': False, 'error': 'provider failed'}
    response = client.post('/transcribe', json=payload)
    assert response.status_code == 502 and 'provider failed' in response.text
    api = sys.modules['pilotage_test_api']
    monkeypatch.setattr(api, 'config', lambda: {'requests': {'enabled': False}})
    assert client.post('/transcribe', json=payload).status_code == 404


@pytest.mark.parametrize('case', ['success', 'empty', 'nonzero', 'timeout', 'missing'])
def test_transcribe_command(env, monkeypatch, caplog, case):
    client, _ = env
    paths = []
    def transcribe(path):
        paths.append(Path(path))
        assert paths[-1].read_bytes() == b'audio'
        return {'success': True, 'transcript': ' fallback '}
    speech = types.ModuleType('speech'); speech.__path__ = []
    voice = types.ModuleType('speech.voice'); voice.__path__ = []
    mode = types.ModuleType('speech.voice.mode'); mode.transcribe_recording = transcribe
    for name, module in [('speech', speech), ('speech.voice', voice), ('speech.voice.mode', mode)]:
        monkeypatch.setitem(sys.modules, name, module)

    script = "import pathlib, sys; assert len(sys.argv) == 2 and pathlib.Path(sys.argv[-1]).read_bytes() == b'audio'; "
    script += {'success': "print(' command text ')", 'empty': 'pass',
               'nonzero': "print('command failed', file=sys.stderr); sys.exit(7)"}.get(case, 'pass')
    command = [sys.executable, '-c', script] if case != 'missing' else ['/nonexistent/transcriber']
    config_path = Path(os.environ['PILOTAGE_CONFIG'])
    config = yaml.safe_load(config_path.read_text())
    config['requests']['transcribe_command'] = command
    config_path.write_text(yaml.safe_dump(config))
    if case == 'timeout':
        def timeout(args, **kwargs):
            assert args[:-1] == command and Path(args[-1]).read_bytes() == b'audio'
            assert kwargs['timeout'] == 170
            raise subprocess.TimeoutExpired(args, kwargs['timeout'])
        monkeypatch.setattr(subprocess, 'run', timeout)
    response = client.post('/transcribe', json={'type': 'audio/webm', 'data': base64.b64encode(b'audio').decode()})
    assert response.status_code == 200, response.text
    if case in ('success', 'empty'):
        assert response.json() == {'text': 'command text' if case == 'success' else ''}
        assert not paths
    else:
        assert response.json() == {'text': 'fallback'}
        assert len(paths) == 1 and not paths[0].exists()
        assert len(caplog.records) == 1
        assert ('command failed' if case == 'nonzero' else 'timed out' if case == 'timeout' else 'Transcription command failed') in caplog.text  # the OS words the missing file


def test_voice_ui():
    script = r"""
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const code=src.slice(src.indexOf('  function useVoice('),src.indexOf('  const metrics ='));
let slots=[], i=0, calls=[], resolveTranscription, stopped=0;
const useState=init=>{const k=i++;if(!(k in slots)) slots[k]=typeof init==='function'?init():init;return [slots[k],v=>{slots[k]=v}];};
const useRef=init=>{const k=i++;return slots[k]||(slots[k]={current:init});};
const useDraft=()=>{const [v,set]=useState('');return [v,set,()=>set('')];};
class Recorder { static isTypeSupported(t){return t.startsWith('audio/webm')} constructor(){this.mimeType='audio/webm';this.state='inactive'} start(){this.state='recording'} stop(){this.state='inactive';this.ondataavailable({data:new Blob(['audio'])});this.onstop()} }
class Reader {readAsDataURL(){this.result='data:audio/webm;base64,YXVkaW8=';this.onload()}}
const ctx={useState,useRef,useDraft,useEffect:()=>{},MediaRecorder:Recorder,FileReader:Reader,Blob,setInterval,clearInterval,
 navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped++}}]})}},window:{},
 useImages:()=>({payload:()=>[],clear(){},zone:{}}),ProjectPicker:()=>{},icon:()=>null,
 h:(type,props,...kids)=>({type,props:props||{},kids:kids.flat().filter(x=>x!=null&&x!==false)}),
 t:k=>k,text:s=>s,button:(label,fn,cls,disabled)=>({type:'button',props:{onClick:fn,disabled},kids:[label]}),
 loadingBox:(label,cls,...kids)=>({type:'div',props:{className:cls},kids}),sk:()=>null,
 cardId:()=>null,API:'/',readError:e=>e.message,SDK:{fetchJSON:(url,opts)=>{calls.push({url,opts});return new Promise(r=>resolveTranscription=r)}}};
vm.runInNewContext(code+'\nthis.Ask=Ask;',ctx);
const render=()=>{i=0;return ctx.Ask({projects:[],reload:async()=>{}})};
const all=(n,p)=>!n||typeof n!=='object'?[]:[...(p(n)?[n]:[]),...(n.kids||[]).flatMap(x=>all(x,p))];
const one=(n,p)=>{const a=all(n,p);assert(a.length);return a[0]};
(async()=>{
 let tree=render();one(tree,n=>n.props['aria-expanded']!==undefined).props.onClick();tree=render();
 one(tree,n=>n.type==='textarea').props.onChange({target:{value:'Original'}});tree=render();
 await one(tree,n=>n.props['aria-label']==='voiceRecord').props.onClick();tree=render();
 assert(one(tree,n=>n.kids[0]==='send').props.disabled);
 one(tree,n=>n.kids[0]==='voiceStop').props.onClick();tree=render();
 assert.equal(stopped,1);assert(one(tree,n=>n.kids[0]==='send').props.disabled);
 await Promise.resolve();assert.equal(calls.length,1);assert.equal(calls[0].url,'/transcribe');assert.equal(calls[0].opts.timeoutMs,180000);
 resolveTranscription({text:'spoken'});await new Promise(r=>setImmediate(r));tree=render();
 assert.equal(one(tree,n=>n.type==='textarea').props.value,'Original\nspoken');assert.equal(calls.length,1);
 assert(!one(tree,n=>n.kids[0]==='send').props.disabled);
 let grant;ctx.navigator.mediaDevices.getUserMedia=()=>new Promise(r=>grant=r);
 const starting=one(tree,n=>n.props['aria-label']==='voiceRecord').props.onClick();tree=render();
 assert(one(tree,n=>n.kids[0]==='send').props.disabled);
 one(tree,n=>n.props.className==='ask-x').props.onClick();
 grant({getTracks:()=>[{stop(){stopped++}}]});await starting;
 assert.equal(stopped,2);assert.equal(calls.length,1);
})().catch(e=>{console.error(e);process.exit(1)});
"""
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)


def test_composer_voice_ui():
    script = r"""
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const src=fs.readFileSync(process.argv[1],'utf8');
const code=src.slice(src.indexOf('  function Composer('),src.indexOf('  function Row(')) + src.slice(src.indexOf('  function useVoice('),src.indexOf('  function Ask('));
let slots=[], i=0, sent=[], resolveTranscription, rejectTranscription;
const useState=init=>{const k=i++;if(!(k in slots)) slots[k]=typeof init==='function'?init():init;return [slots[k],v=>{slots[k]=v}];};
const useRef=init=>{const k=i++;return slots[k]||(slots[k]={current:init});};
const useDraft=()=>{const [v,set]=useState('');return [v,set,()=>set('')];};
class Recorder { static isTypeSupported(t){return t.startsWith('audio/webm')} constructor(){this.mimeType='audio/webm';this.state='inactive'} start(){this.state='recording'} stop(){this.state='inactive';this.ondataavailable({data:new Blob(['audio'])});this.onstop()} }
class Reader {readAsDataURL(){this.result='data:audio/webm;base64,YXVkaW8=';this.onload()}}
const ctx={useState,useRef,useDraft,useEffect:()=>{},MediaRecorder:Recorder,FileReader:Reader,Blob,setInterval,clearInterval,keptImages:new Map(),pendingImages:new Map(),config:{modules:{requests:false}},
 navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}},
 h:(type,props,...kids)=>({type,props:props||{},kids:kids.flat().filter(x=>x!=null&&x!==false)}),
 t:k=>k,icon:k=>k,button:(label,fn,cls,disabled)=>({type:'button',props:{onClick:fn,disabled},kids:[label]}),
 loadingBox:(label,cls,...kids)=>({type:'div',props:{className:cls},kids}),sk:()=>null,
 API:'/',readError:e=>e.message,SDK:{fetchJSON:()=>new Promise((resolve,reject)=>{resolveTranscription=resolve;rejectTranscription=reject})}};
vm.runInNewContext(code+'\nthis.Composer=Composer;',ctx);
const render=()=>{i=0;return ctx.Composer({onSend:(...args)=>{sent.push(args)},busy:false})};
const all=(n,p)=>!n||typeof n!=='object'?[]:[...(p(n)?[n]:[]),...(n.kids||[]).flatMap(x=>all(x,p))];
const one=(n,p)=>{const a=all(n,p);assert(a.length,'missing element');return a[0]};
const mic=t=>one(t,n=>n.props['aria-label']==='voiceRecord');
const send=t=>one(t,n=>n.type==='button' && /composer-send/.test(n.props.className||''));
const textarea=t=>one(t,n=>n.type==='textarea');
const key=t=>textarea(t).props.onKeyDown({key:'Enter',ctrlKey:true,preventDefault(){}});
(async()=>{
 let tree=render();assert.equal(all(tree,n=>n.props['aria-label']==='voiceRecord').length,0);
 ctx.config.modules.requests=true;tree=render();assert(mic(tree));
 await mic(tree).props.onClick();tree=render();assert(send(tree).props.disabled);send(tree).props.onClick();assert.equal(sent.length,0);
 one(tree,n=>n.kids[0]==='voiceCancel').props.onClick();tree=render();
 const picked=[{name:'a.png',type:'image/png',data:'QQ==',preview:'data:'}];slots[1]=picked;slots[5].current=picked;
 textarea(tree).props.onChange({target:{value:'Original',style:{},scrollHeight:20}});tree=render();
 await mic(tree).props.onClick();tree=render();assert(send(tree).props.disabled);send(tree).props.onClick();key(tree);assert.equal(sent.length,0);
 one(tree,n=>n.kids[0]==='voiceStop').props.onClick();tree=render();assert(send(tree).props.disabled);send(tree).props.onClick();key(tree);assert.equal(sent.length,0);
 await Promise.resolve();resolveTranscription({text:'spoken'});await new Promise(r=>setImmediate(r));tree=render();
 assert.equal(textarea(tree).props.value,'Original\nspoken');assert.equal(sent.length,0);assert(!send(tree).props.disabled);assert(one(tree,n=>n.props.className==='composer-thumb'));assert.equal(slots[1][0].data,'QQ==');
 await mic(tree).props.onClick();tree=render();one(tree,n=>n.kids[0]==='voiceStop').props.onClick();await Promise.resolve();
 rejectTranscription(new Error('transcription failed'));await new Promise(r=>setImmediate(r));tree=render();
 assert.equal(textarea(tree).props.value,'Original\nspoken');assert.equal(one(tree,n=>n.props.className==='composer-error').kids[0],'transcription failed');assert.equal(sent.length,0);
})().catch(e=>{console.error(e);process.exit(1)});
"""
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)
