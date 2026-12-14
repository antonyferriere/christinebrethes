import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeAnalytics, safePath, interaction } from '../src/scripts/analytics.js';
import { readFileSync } from 'node:fs';
import { CONSENT_EVENT, CONSENT_KEY, makeConsent } from '../src/scripts/consent-state.js';
function environment(id, options = {}) {
 const values=new Map(); const appends=[]; const events=new Map(); let reloads=0;
 globalThis.window=new EventTarget();
 window.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 globalThis.location={origin:'https://example.test',pathname:'/contact/',hostname:'example.test',search:'',hash:'',reload:()=>reloads++, ...options};
 globalThis.document={cookie:'',querySelector:()=>({dataset:{gaId:id}}),createElement:()=>({}),head:{append:node=>appends.push(node)},getElementById:()=>({remove(){}}),addEventListener:(name,callback)=>events.set(name,callback)};
 const choose=analytics=>{values.set(CONSENT_KEY,JSON.stringify(makeConsent(analytics)));window.dispatchEvent(new Event(CONSENT_EVENT));};
 return {appends,events,choose,reloads:()=>reloads};
}
test('aucune librairie Google sans identifiant ou sans consentement',()=>{
 let env=environment('');initializeAnalytics();env.choose(true);assert.equal(env.appends.length,0);
 env=environment('G-ABC1234567');initializeAnalytics();assert.equal(env.appends.length,0);env.choose(false);assert.equal(env.appends.length,0);
});
test('acceptation unique, événements sans URL sensible, révocation immédiate',()=>{
 const env=environment('G-ABC1234567');initializeAnalytics();env.choose(true);env.choose(true);
 assert.equal(env.appends.length,1);
 let commands=window.dataLayer.map(item=>Array.from(item));
 assert.equal(commands.filter(c=>c[0]==='event'&&c[1]==='page_view').length,1);
 env.events.get('click')({target:{closest:()=>({href:'mailto:private@example.test?body=secret'})}});
 commands=window.dataLayer.map(item=>Array.from(item));
 assert.equal(commands.at(-1)[1],'email_click');assert.ok(!JSON.stringify(commands).includes('private'));assert.ok(!JSON.stringify(commands).includes('secret'));
 assert.equal(commands.find(c=>c[0]==='consent'&&c[1]==='update')[2].ad_storage,'denied');
 env.choose(false);assert.equal(window['ga-disable-G-ABC1234567'],true);assert.equal(env.reloads(),1);assert.equal(window.dataLayer.length,0);
 env.events.get('click')({target:{closest:()=>({href:'tel:+33123456789'})}});assert.equal(window.dataLayer.length,0);
});
test('chemins inconnus et événements non prévus exclus',()=>{
 assert.equal(safePath('/person/private@example.test'),null);
 assert.equal(interaction(new URL('https://external.test/?email=x'),'https://example.test'),null);
});

test('no tag on unknown paths, URLs with parameters or local production ID', () => {
 for (const options of [{pathname:'/unknown/private@example.test'},{search:'?email=private@example.test'},{hash:'#private'}]) {
   const env=environment('G-ABC1234567',options); env.choose(true); initializeAnalytics(); assert.equal(env.appends.length,0);
 }
 const env=environment('G-5697087JK8'); env.choose(true); initializeAnalytics(); assert.equal(env.appends.length,0);
 assert.equal(safePath('/tarifs/'),'/tarifs/');
});

test('all generated canonical pages are measured after consent, including health and legal pages', () => {
 const paths = [...readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
 for (const pathname of [...paths,'/404.html']) {
   const env=environment('G-ABC1234567',{pathname}); initializeAnalytics(); assert.equal(env.appends.length,0);
   env.choose(true); assert.equal(env.appends.length,1,pathname);
   const view=window.dataLayer.find(c=>c[0]==='event'&&c[1]==='page_view');
   assert.equal(view[2].page_location,'https://example.test'+safePath(pathname));
   env.choose(false);
 }
 assert.equal(safePath('/contact/index.html'),'/contact/');
});

 test('LinkedIn: official HTTPS hosts only, generic event after consent, no destination data', () => {
 const origin='https://example.test';
 for (const href of ['https://www.linkedin.com/in/christinebrethes/', 'https://linkedin.com/posts/example?private=secret']) assert.equal(interaction(new URL(href),origin),'linkedin_click');
 for (const href of ['https://linkedin.com.example.test/', 'https://example.test/?url=linkedin.com', 'http://www.linkedin.com/in/example/']) assert.equal(interaction(new URL(href),origin),null);
 const env=environment('G-ABC1234567');
 initializeAnalytics();
 const click=()=>env.events.get('click')({target:{closest:()=>({href:'https://www.linkedin.com/in/private-profile/?private=secret#fragment'})}});
 click(); assert.equal(env.appends.length,0); assert.equal(window.dataLayer,undefined);
 env.choose(true); click();
 const events=window.dataLayer.filter(c=>c[0]==='event'&&c[1]==='linkedin_click');
 assert.equal(events.length,1);
 assert.deepEqual(events[0][2],{send_to:'G-ABC1234567',page_location:origin+'/contact/',page_referrer:'',ignore_referrer:true,page_title:'/contact/'});
 env.choose(false); click(); assert.equal(window.dataLayer.length,0);
 });

test('Instagram: official HTTPS hosts only, generic contact event after consent', () => {
 const origin='https://example.test';
 for (const href of ['https://www.instagram.com/example/', 'https://instagram.com/p/example/?private=secret']) assert.equal(interaction(new URL(href),origin),'instagram_click');
 for (const href of ['https://instagram.com.example.test/', 'https://example.test/?url=instagram.com', 'http://www.instagram.com/example/']) assert.equal(interaction(new URL(href),origin),null);
 const env=environment('G-ABC1234567');
 initializeAnalytics();
 const click=()=>env.events.get('click')({target:{closest:()=>({href:'https://www.instagram.com/private-profile/?private=secret#fragment'})}});
 click(); assert.equal(env.appends.length,0); assert.equal(window.dataLayer,undefined);
 env.choose(true); click();
 const events=window.dataLayer.filter(c=>c[0]==='event'&&c[1]==='instagram_click');
 assert.equal(events.length,1);
 assert.deepEqual(events[0][2],{send_to:'G-ABC1234567',page_location:origin+'/contact/',page_referrer:'',ignore_referrer:true,page_title:'/contact/'});
 env.choose(false); click(); assert.equal(window.dataLayer.length,0);
});
