import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePosts } from '../src/scripts/resources.js';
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
