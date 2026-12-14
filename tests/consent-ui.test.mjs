import test from 'node:test';
import assert from 'node:assert/strict';
import { consentMarkup } from '../src/scripts/consent-ui.js';
import { readFileSync } from 'node:fs';
test('une finalité, boutons outline équivalents, croix accessible',()=>{
 const html=consentMarkup(true);
 assert.match(html,/class="button button-outline" data-consent="no">Tout refuser/);
 assert.match(html,/class="button button-outline" data-consent="yes">Tout accepter/);
 assert.doesNotMatch(html,/checked|Personnaliser/);
 assert.match(html,/aria-label="Fermer et refuser les cookies facultatifs"/);
 assert.match(html,/Fermer vaut refus/);
 assert.match(consentMarkup(true,true),/Fermer sans modifier mon choix/);
 assert.match(consentMarkup(true,false),/Mesure d’audience refusée/);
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
});
