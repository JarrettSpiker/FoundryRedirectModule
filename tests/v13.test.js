const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {JSDOM} = require('jsdom');

test('v13 invitation hook adds functional redirect links using ApplicationV2', async () => {
  const dom = new JSDOM('<section id="invitation-links"><div class="window-content"><p class="hint">Native invitation links</p><div class="form-group">Native</div></div></section>', {url:'https://foundry.example/'});
  const hooks = {}, requests = [], copied = [];
  const user = {isGM:true, getFlag:()=> 'existing-id', setFlag:async()=>{}};
  const context = {console, CONFIG:{debug:{}}, URLSearchParams, setTimeout:()=>0, clearTimeout, game:{user, data:{addresses:{local:'http://localhost:30000', remote:'http://example.com:30000'}}, clipboard:{copyPlainText:v=>copied.push(v)}}, ui:{notifications:{info(){},error(){}}}, Hooks:{on:(n,f)=>hooks[n]=f}, fetch:async (url,opts)=>{requests.push([url,opts]);return {ok:true,status:200,text:async()=> 'https://foundryredirect.com/demo'}}, foundry:{applications:{handlebars:{renderTemplate:async()=>'<input class="invite-link" value="https://foundryredirect.com/demo"><a id="customize-redirect-link">Customize</a>'}}}, document:dom.window.document, HTMLElement:dom.window.HTMLElement, HTMLInputElement:dom.window.HTMLInputElement, HTMLAnchorElement:dom.window.HTMLAnchorElement};
  vm.runInNewContext(fs.readFileSync('dist/scripts/module.js','utf8'),context);
  await hooks.ready();
  assert.ok(requests.some(([url,opts])=>opts && opts.method==='POST' && url.includes('external_address=')), 'publishes Foundry v13 addresses');
  const el=dom.window.document.querySelector('#invitation-links');
  await hooks.renderInvitationLinks({render(){}},el);
  assert.ok(el.querySelector('#foundry-redirect-data'), 'redirect section inserted');
  el.querySelector('.invite-link').click();
  assert.deepEqual(copied,['https://foundryredirect.com/demo']);
});
