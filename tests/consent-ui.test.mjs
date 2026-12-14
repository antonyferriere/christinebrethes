import test from 'node:test';
import assert from 'node:assert/strict';
import { consentMarkup } from '../src/scripts/consent-ui.js';
import { readFileSync } from 'node:fs';
test('une finalité, deux boutons pleins équivalents, aucun état ni croix',()=>{
 const html=consentMarkup(true);
 assert.match(html,/class="button" data-consent="no">Tout refuser/);
 assert.match(html,/class="button" data-consent="yes">Tout accepter/);
 assert.doesNotMatch(html,/checked|Personnaliser|button-outline|consent-close|data-consent-dismiss|Fermer vaut refus|Mesure d’audience acceptée|Mesure d’audience refusée/);
 assert.equal(consentMarkup(true,true),consentMarkup(true,false));
});
test('sans finalité active, aucun faux consentement ; accès footer permanent',()=>{
 const html=consentMarkup(false);assert.doesNotMatch(html,/data-consent="/);assert.match(html,/Aucun outil facultatif/);
 for(const p of ['index.html','contact/index.html'])assert.match(readFileSync('dist/'+p,'utf8'),/data-cookie-settings>Gestion des cookies/);
});
test('bandeau fixe non modal et styles responsive',()=>{
 const source=readFileSync('src/scripts/consent-ui.js','utf8');
 const css=readFileSync('src/styles/components.css','utf8');
 assert.doesNotMatch(source,/showModal\(|createElement\('dialog'\)/);
 assert.match(source,/createElement\('section'\)/);
 assert.match(css,/\.consent-banner\s*\{\s*position: fixed/);
 assert.match(css,/@media \(max-width: 839px\)/);
 assert.match(source,/INITIAL_DELAY = 400/);
 assert.match(source,/addEventListener\('load', scheduleInitialBanner/);
 assert.match(css,/@keyframes consent-arrive/);
 assert.match(css,/@media \(prefers-reduced-motion: reduce\)/);
});
