import subprocess
from pathlib import Path


def test_address_aliases():
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const fragment = src.slice(src.indexOf('  const ADDRESS_KEYS'), src.indexOf('  let rest ='));
const location = {hash:'', pathname:'/', search:'', replace(s){this.hash=s.slice(s.indexOf('#'));}};
const ctx = {URLSearchParams, location};
vm.runInNewContext(fragment + '\nthis.readAddress=readAddress; this.writeAddress=writeAddress;', ctx);
for (const query of ['projet=x&carte=b~t_1', 'project=x&card=b~t_1']) {
  location.hash = '#/pilotage?' + query;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.readAddress())), {projet:'x',vue:'',carte:'b~t_1',historique:'',point:'',file:'',start_date:'',end_date:''});
  ctx.writeAddress(ctx.readAddress());
  assert.equal(location.hash, '#/pilotage?project=x&card=b~t_1');
}
location.hash = '#/pilotage?project=&projet=old&card=new&carte=old';
assert.equal(ctx.readAddress().projet, '');
assert.equal(ctx.readAddress().carte, 'new');
const bookmark = src.slice(src.indexOf('    const query = new URLSearchParams(location.search);', src.indexOf('// Bookmark and Homarr link:')), src.indexOf('\n  }\n};', src.indexOf('// Bookmark and Homarr link:')));
for (const search of ['?pilotage&projet=x&carte=b~t_1&keep=1', '?pilotage&project=x&card=b~t_1&keep=1']) {
  let navigated, replaced;
  location.search = search; location.hash = '';
  ctx.history = {state:null, replaceState:(_s,_t,url) => {replaced=url}};
  ctx.host = {navigate:url => {navigated=url}};
  ctx.setTimeout = fn => fn();
  vm.runInNewContext('(() => {' + bookmark + '})()', ctx);
  assert.equal(navigated, '/pilotage?project=x&card=b~t_1');
  assert.equal(replaced, '/?keep=1');
}
"""
    subprocess.run(['node', '-e', script, str(Path(__file__).resolve().parents[1] / 'desktop/plugin.js')], check=True)
