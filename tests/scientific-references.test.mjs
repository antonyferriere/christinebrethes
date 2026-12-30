import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scientificReferences } from '../src/data/scientific-references.mjs';
test('trois publications documentées, sur la page ressources et renvoi depuis la méditation',()=>{
 const meditation=readFileSync('dist/accompagnements/pleine-conscience/index.html','utf8');
 assert.ok(meditation.includes('href="/ressources/#publications-scientifiques"'));

 const html=readFileSync('dist/ressources/index.html','utf8');
 assert.ok(html.includes('id="publications-scientifiques"'));
 assert.equal(scientificReferences.length,3);
 for (const r of scientificReferences) {
   assert.equal(new URL(r.url).protocol, 'https:');
   assert.ok(r.authors && r.journal && r.year);
   assert.ok(html.includes(r.url));
   assert.ok(!meditation.includes(r.url));
 }
 assert.ok(!readFileSync('dist/index.html','utf8').includes('scientific-references'));
});
