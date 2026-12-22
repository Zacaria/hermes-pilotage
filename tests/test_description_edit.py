"""Exercise the card description section using the shipped desktop component code."""
import subprocess
from pathlib import Path


def test_description_pencil_and_edit_journey():
    js = Path(__file__).resolve().parents[1] / 'desktop' / 'plugin.js'
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const section = src.split('\n').find(line => line.includes('const section = (label, content, action, beside)'));
const expression = src.split('\n').find(line => line.includes("section('queueBody',editing"));
assert(section && expression);
let ctx = {editing:false, busy:false, body:'', card:{body:'Original'}, calls:[], success:true};
Object.assign(ctx, {
  h:(type, props, ...kids) => ({type, props:props || {}, kids}),
  t:key => key, icon:name => ({icon:name}), richBody:body => body,
  button:(label, onClick, cls, disabled) => ({type:'button', props:{label,onClick,disabled}, kids:[label]}),
  setBody:value => {ctx.body=value}, setEditing:value => {ctx.editing=value},
  clearBody:() => {ctx.body=''}, write:async (path, fields) => {ctx.calls.push([path, fields.body]); return ctx.success}
});
vm.createContext(ctx);
vm.runInContext(section + '\nthis.render = () => ' + expression.trim().replace(/,$/, '') + ';', ctx);
const find = (n, f) => !n || typeof n !== 'object' ? null : (n.props && f(n)) ? n : (n.kids || []).map(k => find(k, f)).find(Boolean);
const pencil = tree => find(tree, n => n.type === 'button' && n.props['aria-label'] === 'sheetEdit');
(async () => {
  let tree = ctx.render(), title = find(tree, n => n.props.className === 'sheet-part-title');
  assert.equal(title.kids[0].type, 'h3');
  assert.strictEqual(title.kids[1], pencil(tree));
  assert.equal(pencil(tree).props.title, 'sheetEdit');
  assert.equal(pencil(tree).kids[0].icon, 'edit');
  assert.equal(pencil(tree).props.disabled, false);
  pencil(tree).props.onClick(); assert.equal(ctx.editing, true); assert.equal(ctx.body, 'Original');
  tree = ctx.render(); assert.equal(pencil(tree).props.disabled, true);
  let textarea = find(tree, n => n.type === 'textarea');
  assert.equal(textarea.props.value, 'Original'); textarea.props.onChange({target:{value:'Changed'}});
  tree = ctx.render(); ctx.success = false;
  await find(tree, n => n.props.label === 'sheetSave').props.onClick();
  assert.equal(ctx.editing, true); assert.equal(ctx.body, 'Changed');
  ctx.success = true; await find(ctx.render(), n => n.props.label === 'sheetSave').props.onClick();
  assert.deepEqual(ctx.calls, [['card/edit','Changed'], ['card/edit','Changed']]);
  assert.equal(ctx.editing, false); assert.equal(ctx.body, '');
  ctx.body = 'Draft'; pencil(ctx.render()).props.onClick(); assert.equal(ctx.body, 'Draft');
  find(ctx.render(), n => n.props.label === 'cancel').props.onClick();
  assert.equal(ctx.editing, false); assert.equal(ctx.body, '');
  ctx.busy = true; assert.equal(pencil(ctx.render()).props.disabled, true);
})().catch(err => { console.error(err); process.exit(1); });
"""
    subprocess.run(['node', '-e', script, str(js)], check=True)
