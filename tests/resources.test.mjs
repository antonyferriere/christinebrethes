import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePosts, parseStudies } from '../src/scripts/resources.js';
import { readFileSync } from 'node:fs';

const header = 'Date,Thème,Titre,Extrait,Lien LinkedIn\r\n';
const row = '2026-12-01,Travail,"Santé, travail","Un ""mot""\net une suite",https://www.linkedin.com/posts/exemple\r\n';

test('le CSV conserve ponctuation et retours, limite la sélection à quatre', () => {
  const posts = parsePosts(header + row.repeat(5));
  assert.equal(posts.length, 4);
  assert.equal(posts[0].title, 'Santé, travail');
  assert.equal(posts[0].excerpt, 'Un "mot"\net une suite');
});

test('tableau vide, réponse HTML, date impossible et liens tiers ignorés', () => {
  for (const invalid of ['', '<html>', header, header + row.replace('12-01', '02-30'),
    header + row.replace('linkedin.com', 'linkedin.com.example.org'), header + row.replace('Travail', '')]) {
    assert.equal(parsePosts(invalid).length, 0);
  }
});

test('ressources accessibles depuis le second sous-menu et sans script', () => {
  const html = readFileSync('dist/ressources/index.html', 'utf8');
  assert.ok(html.includes('aria-controls="about-submenu"'));
  assert.ok(html.includes('href="/ressources/" aria-current="page"'));
  assert.ok(html.includes('Retrouver toutes mes publications sur LinkedIn'));
  assert.ok(!html.includes('Quel nouvel élan souhaitez-vous donner à vos projets'));
});

const combined = header.trim() + ',Titre scientifique,Auteurs,Année,Revue,Résumé,URL directe\n';
const study = 'Étude,Auteur,2022,Revue,"Résumé, limites",https://link.springer.com/article/10.1007/s11065-021-09519-y';

test('les études et posts sont des sélections indépendantes dans le même CSV', () => {
  const csv = combined + row.trim() + ',' + study + '\n,,,,,' + study;
  assert.equal(parsePosts(csv).length, 1);
  assert.equal(parseStudies(csv).length, 2);
  assert.equal(parseStudies(csv)[0].url, 'https://link.springer.com/article/10.1007/s11065-021-09519-y');
  assert.equal(parseStudies(csv)[0].summary, 'Résumé, limites');
  assert.deepEqual(parseStudies(combined + row.trim() + ',,,,,,'), []);
  assert.equal(parseStudies(header + row), null);
  assert.equal(parseStudies(combined + ',,,,,#REF!'), null);
  assert.equal(parseStudies(combined + ',,,,,' + study.replace('https:', 'javascript:')), null);
});

test('liens courts officiels de posts LinkedIn uniquement', () => {
  const short = header + row.replace('www.linkedin.com/posts/exemple', 'lnkd.in/p/Ab-123');
  assert.equal(parsePosts(short).length, 1);
  assert.equal(parsePosts(short.replace('/p/', '/')).length, 0);
});
