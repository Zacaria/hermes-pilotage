// Exercise the actual plugin dialogs with in-memory data and native keyboard events.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PW_MODULE || 'playwright');
const react = process.env.REACT_ESM_DIR;
const components = 'CardSheet, HistoryPanel, CommunicationDialog, HouseDialog, QuickSearch';
const source = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8') +
  '\nexport { ' + components + ' };';
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>*{box-sizing:border-box}body{margin:0}</style>
<script type="importmap">{"imports":{"react":"/react.js","react-dom/client":"/react-dom.js","@hermes/plugin-sdk":"/sdk.js"}}</script>
<div id="root"></div><script type="module" src="/entry.js"></script>`;
const entry = `import React from 'react';
import {createRoot} from 'react-dom/client';
import plugin, { ${components} } from './plugin.js';
const item = {board:'default', task_id:'t_1', title:'A card', status:'blocked', question:'What next?'};
const post = {id:'one', status:'draft', channel:'x', text:'Example'};
const data = {running:{by_project:[]},desks:{max:1,open:1,drawn:1},ready:[],stale:[],counts:{ready:0}};
const card = {...item,task:{status:'blocked'}, body:'A description', comments:[], links:{parents:[],children:[]},
  attachments:[{id:'one',filename:'square.png',content_type:'image/png',size:128,created_at:1700000000}]};
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 64;
canvas.getContext('2d').fillRect(5,5,54,54);
plugin.register({onDispose(){},registerMany(){},storage:{get:(k,d)=>d,set:()=>{}},rest:async (route, options) => {
  if(options?.method)throw Error('No writes');
  switch(route.split('?')[0]) {
    case '/history':
      if (route.includes('day=')) await new Promise(done => { window.finishDay = done; });
      return {day:'2026-08-04',previous:'2026-08-03',next:'2026-08-05',items:[]};
    case '/card': return card;
    case '/card/attachment': return {content_type:'image/png',data:canvas.toDataURL().split(',')[1]};
    default: return {};
  }
}});
function Fixture(){
  const [which,open] = React.useState('');
  const close = () => open('');
  const panels = {
    card: React.createElement(CardSheet,{item,close}),
    history: React.createElement(HistoryPanel,{projects:[{slug:'sample',name:'Example'}],close}),
    post: React.createElement(CommunicationDialog,{post,items:[],close}),
    house: React.createElement(HouseDialog,{data,close}),
    search: React.createElement(QuickSearch,{close})
  };
  return React.createElement('main',{className:'pilotage'},
    ...Object.keys(panels).map(id=>React.createElement('button',{id,key:id,onClick:()=>open(id)},id)),
    panels[which], React.createElement('button',{id:'back'},'Outside'));
}
createRoot(document.querySelector('#root')).render(React.createElement(Fixture));`;

async function exercise(page) {
  const key = name => page.keyboard.press(name);
  const wait = selector => page.waitForFunction(s => document.querySelector(s), selector);
  const focused = selector => page.waitForFunction(s => document.activeElement.matches(s), selector);
  const enter = async selector => {
    await page.focus(selector);
    await key('Enter');
  };
  // Walk the browser's own Tab order once. Reverse through exactly the same elements.
  async function cycle(root, first, required) {
    await focused(first);
    await page.evaluate(() => { window.stops = [document.activeElement]; });
    for (let step = 1; step <= 40; step++) {
      await key('Tab');
      const again = await page.evaluate(selector => {
        const el = document.activeElement;
        if (!document.querySelector(selector).contains(el)) throw Error('Tab escaped ' + selector);
        if (el === window.stops[0]) return true;
        if (window.stops.includes(el)) throw Error('Unexpected cycle ' + selector);
        window.stops.push(el);
        return false;
      }, root);
      if (again) break;
    }
    await focused(first);
    const count = await page.evaluate(selectors => {
      for (const s of selectors) {
        if (!window.stops.some(el => el.matches(s))) throw Error('Missed ' + s);
      }
      return window.stops.length;
    }, required);
    for (let i = count - 1; i >= 0; i--) {
      await key('Shift+Tab');
      await page.evaluate(n => {
        if (document.activeElement !== window.stops[n]) throw Error('Wrong reverse stop ' + n);
      }, i);
    }
  }

  await enter('#card');
  await wait('.sheet-thumb:enabled');
  await focused('.card-sheet');
  await key('Shift+Tab');
  await focused('.sheet-att-actions button');
  await key('Tab');
  await cycle('.card-sheet', '.sheet-id', ['.sheet-close','.composer textarea','.sheet-thumb']);
  await enter('.sheet-tools .menu > button');
  await key('Tab');
  await focused('.sheet-tools .menu-list button');
  await key('Escape');
  await focused('.sheet-tools .menu > button');
  await enter('.sheet-thumb');
  await focused('.sheet-zoom');
  await key('Tab');
  await cycle('.sheet-zoom', '.sheet-zoom-tools button:first-child', ['.sheet-zoom .sheet-close']);
  await key('Escape');
  await focused('.sheet-thumb');
  await key('Escape');
  await focused('#card');

  await enter('#history');
  await wait('.history-date button:enabled');
  await focused('.history-panel');
  await key('Tab');
  const first = await page.evaluate(() => matchMedia('(max-width:600px)').matches ? '.picker-toggle' : '.history-resize');
  await cycle('.history-panel', first, ['.picker-toggle','.history-close','.history-date button']);
  // During the request both day controls are disabled and focus can fall back to body.
  await key('Shift+Tab');
  await focused('.history-date button:last-child');
  await key('Enter');
  await wait('.history-date button:disabled');
  await key('Tab');
  await focused(first);
  await page.evaluate(() => window.finishDay());
  await wait('.history-date button:enabled');
  await enter('.picker-toggle');
  await focused('.picker-popover input[type=search]');
  await key('Tab');
  await focused('.picker-popover input[type=checkbox]');
  await key('Escape');
  await focused('.picker-toggle');
  await key('Escape');
  await focused('#history');

  await enter('#post');
  await focused('.comms-dialog');
  await key('Tab');
  await cycle('.comms-dialog', '.comms-dialog header button', ['textarea','.comms-dialog-actions button:last-child']);
  await enter('.comms-dialog-actions button[title]');
  await cycle('.comms-confirm', '.comms-confirm button:first-child', ['.comms-confirm button:last-child']);
  await key('Escape');
  await focused('.comms-dialog-actions button[title]');
  await key('Escape');
  await focused('#post');

  await enter('#house');
  await focused('.house-dialog');
  await key('Tab');
  await cycle('.house-dialog', '.house-size', []);
  await key('Escape');
  await focused('#house');
  await enter('#search');
  await cycle('.qs-panel', '.qs-field input', []);
  await key('Escape');
  await focused('#search');
  await key('Tab');
  await focused('#back');
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox']});
  const files = new Map([
    ['/', html], ['/entry.js', entry], ['/plugin.js', source],
    ['/sdk.js', 'export const host={}, ROUTES_AREA="routes", SIDEBAR_NAV_AREA="sidebar";'],
    ['/react.js', fs.readFileSync(path.join(react, 'react.js'))],
    ['/react-dom.js', fs.readFileSync(path.join(react, 'react-dom.js'))]
  ]);
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage({viewport:{width,height:900}, reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      page.on('pageerror', error => { throw error; });
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        const body = url.origin === 'http://pilotage.test' && files.get(url.pathname);
        if (!body) return route.abort();
        return route.fulfill({contentType:url.pathname === '/' ? 'text/html' : 'text/javascript',body});
      });
      await page.goto('http://pilotage.test/');
      await exercise(page);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
