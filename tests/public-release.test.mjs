import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {pages} from '../shared/routes.js';
import {mountSite} from '../shared/public-site.js';

const output=new URL('../dist-public/',import.meta.url);
const entry=()=>readFileSync(new URL('option-e/index.html',output),'utf8');

test('public build and server expose one design and no sample applications',async t=>{
  const child=spawn(process.execPath,[fileURLToPath(new URL('../scripts/serve_public.cjs',import.meta.url))],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']});
  t.after(()=>child.kill());
  const base=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Public preview did not start')),10000);
    child.once('error',error=>{clearTimeout(timer);reject(error);});
    child.once('exit',code=>{clearTimeout(timer);reject(new Error('Public preview exited: '+code));});
    child.stdout.on('data',chunk=>{const url=String(chunk).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];if(url){clearTimeout(timer);resolve(url);}});
  });
  assert.equal((await fetch(base+'/')).status,200);
  for(const url of ['/index.html','/option-a/','/option-b','/option-c/assets/old.js','/option-d/','/option-e','/option-e/']){
    const response=await fetch(base+url,{redirect:'manual'});
    assert.equal(response.status,308,url);assert.equal(response.headers.get('location'),'/',url);
  }
  for(const name of ['residential','business','coverage']){
    const response=await fetch(base+'/'+name+'.html?from=bookmark',{redirect:'manual'});
    assert.equal(response.headers.get('location'),'/?from=bookmark#/'+name);
  }
  assert.equal((await fetch(base+'/option-e/')).status,200);
  const customer=await fetch(base+'/my-ikonectt/',{redirect:'manual'});assert.equal(customer.status,307);assert.equal(customer.headers.get('location'),'https://portal.ikonectt.com/');
  for(const name of ['admin','backend','public_html','.env'])assert.equal((await fetch(base+'/'+name+'/')).status,404,name);
  assert.equal((await fetch(base+'/api/v1/plans')).status,503);
  assert.equal((await fetch(base+'/option-e/',{method:'POST'})).status,405);
  for(const name of ['admin','my-ikonectt','option-a','option-b','option-c','option-d','shared/presentation-links.mjs'])assert.ok(!existsSync(new URL(name,output)),name);
  const html=entry();
  const rootHTML=readFileSync(new URL('index.html',output),'utf8');
  assert.match(rootHTML,/<body data-template="e" data-public-release>/);
  assert.doesNotMatch(rootHTML,/http-equiv="refresh"|<base\s/i);
  const rootDoc=new JSDOM(rootHTML,{url:base+'/'}).window.document;
  assert.equal(new URL(rootDoc.querySelector('link[rel=canonical]').href).pathname,'/');
  for(const node of rootDoc.querySelectorAll('[src],link[href]')){
    const ref=node.getAttribute('src')||node.getAttribute('href');
    if(/^(?:https?:|data:)/.test(ref))continue;
    assert.equal((await fetch(new URL(ref,base),{method:'HEAD'})).status,200,ref);
  }
  assert.match(html,/<body data-template="e" data-public-release>/);
  assert.doesNotMatch(html,/data-option-link|presentation-links/);
  const references=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(([,value])=>value);
  for(const ref of references){
    if(/^(?:https?:|data:|#|mailto:|tel:)/.test(ref))continue;
    const url=new URL(ref,base+'/option-e/');
    const response=await fetch(url,{method:'HEAD'});
    assert.equal(response.status,200,ref);
  }
});

test('all public routes render and old account links never collect credentials',()=>{
  const dom=new JSDOM(entry(),{url:'https://public.example.test/option-e/',pretendToBeVisual:true});
  const win=dom.window,doc=win.document;
  const globals=['window','document','CustomEvent','FormData','AbortController'];
  const before=Object.fromEntries(globals.map(name=>[name,globalThis[name]]));
  for(const name of globals)globalThis[name]=name==='window'?win:win[name];
  win.scrollTo=()=>{};win.matchMedia=()=>({matches:false});
  const stop=mountSite({root:doc.body,home:doc.querySelector('main'),template:'e'});
  try{
    for(const route of Object.keys(pages)){
      win.history.replaceState(null,'','#/'+route);
      win.dispatchEvent(new win.HashChangeEvent('hashchange'));
      assert.equal(doc.body.dataset.route,route);
      const main=doc.querySelector('main:not([hidden])');
      assert.ok(main.querySelector('h1')?.textContent.trim(),route);
      assert.doesNotMatch(main.textContent,/Page not found/,route);
      if(route.startsWith('my-ikonectt/')){
        assert.match(main.textContent,/official portal/);
        assert.equal(main.querySelector('form,input[type=password]'),null);
      }
    }
    for(const route of ['design-options','preview-area','comparison']){
      win.history.replaceState(null,'','#'+route);
      win.dispatchEvent(new win.HashChangeEvent('hashchange'));
      assert.equal(doc.body.dataset.route,'home');
    }
  }finally{stop();win.close();for(const name of globals)globalThis[name]=before[name];}
});
