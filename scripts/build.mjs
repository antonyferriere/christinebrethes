import { privacyConfig } from '../src/data/privacy-config.mjs';
import { accompanimentsPage } from '../src/pages/accompaniments.mjs';
import { pageHero } from '../src/components/page-hero.mjs';
import { mkdir, readdir, readFile, writeFile, cp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { layout } from '../src/components/layout.mjs';
import { sectionHeading, button } from '../src/components/ui.mjs';
import { offerCards, closing, needsSection } from '../src/components/sections.mjs';
import { homePage } from '../src/pages/home.mjs';
import { resourcesPage } from '../src/pages/resources.mjs';
import { aboutPage } from '../src/pages/about.mjs';
import { contactPage } from '../src/pages/contact.mjs';
import { pricingPage } from '../src/pages/pricing.mjs';
import { offerPage } from '../src/pages/offer.mjs';
import { legalPage, privacyPage } from '../src/pages/legal.mjs';
import { offers } from '../src/data/offers.mjs';
import { site, offerPath } from '../src/data/site.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(root, 'dist');
if (process.argv.includes('--production') && !site.productionReady) {
  throw new Error('Publication bloquée : renseigner les validations dans docs/validation-production.md, puis activer productionReady.');
}
// Une nouvelle URL invalide aussi les anciens caches qui ignoraient no-cache.
const scriptNames = ['main.js', 'contact.js', ...(await readdir(resolve(root, 'src/scripts'))).filter(name => name.endsWith('.js') && !['main.js', 'contact.js'].includes(name)).sort()];
const browserScripts = await Promise.all(scriptNames.map(name => readFile(resolve(root, 'src/scripts', name), 'utf8')));
const css = await Promise.all(['tokens', 'base', 'components', 'pages', 'responsive', 'hero', 'page-hero', 'navigation'].map(name => readFile(resolve(root, `src/styles/${name}.css`), 'utf8')));
const assetVersion = createHash('sha256').update(JSON.stringify([...browserScripts, ...css])).digest('hex').slice(0, 16);
const pages = [
  { path: '/', title: 'Coaching santé-travail à Paris, Chartres et en visio', description: 'Retrouver sa place, son rythme et sa capacité d’agir avec Christine Brethes. Coaching professionnel, santé-travail et pleine conscience.', body: homePage(), home: true },
  { path: '/accompagnements/', title: 'Les accompagnements', description: 'Une approche intégrative qui relie santé, travail et équilibre de vie pour accompagner vos transitions.', body: accompanimentsPage() },
  { path: '/a-propos/', title: 'À propos de Christine Brethes', description: 'Découvrez le parcours et l’approche intégrative de Christine Brethes, coach professionnelle certifiée et instructrice en pleine conscience.', body: aboutPage() },
  { path: '/ressources/', title: 'Regards & ressources', description: 'Découvrez les réflexions de Christine Brethes sur la santé au travail et les transitions professionnelles, et trois études sur la pleine conscience.', body: resourcesPage() },
  { path: '/contact/', title: 'Contacter Christine', description: 'Contactez Christine Brethes pour un accompagnement à Paris, Chartres ou en visio, une intervention ou un partenariat.', body: contactPage() },
  { path: '/tarifs/', title: 'Tarifs et modalités des accompagnements', description: 'Tarifs TTC du coaching, des séances de pleine conscience et des ateliers avec Christine Brethes à Paris, Champhol près de Chartres et en visio.', body: pricingPage() },
  { path: '/mentions-legales/', title: 'Mentions légales', description: 'Édition du site, coordonnées professionnelles de Christine Brethes, hébergement et réclamations.', body: legalPage() },
  { path: '/confidentialite/', title: 'Confidentialité', description: 'Informations sur la confidentialité, vos droits sur vos données et le contact dédié du site de Christine Brethes.', body: privacyPage() },
  ...offers.map((offer) => ({ path: offerPath(offer), service: true, title: offer.title, description: offer.summary, body: offerPage(offer) })),
];
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(resolve(root, 'public'), dist, { recursive: true });
if (privacyConfig(process.env, site.productionReady || process.argv.includes('--production') || process.env.NODE_ENV === 'production').id) {
  const apache = await readFile(resolve(dist, '.htaccess'), 'utf8');
  await writeFile(resolve(dist, '.htaccess'), apache.replace("script-src 'self'", "script-src 'self' https://www.googletagmanager.com").replace("img-src 'self' data:", "img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com").replace("connect-src https://docs.google.com", "connect-src https://docs.google.com 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com"));
}

for (const page of pages) {
  const directory = resolve(dist, `.${page.path}`);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, 'index.html'), layout({ ...page, assetVersion }));
}
await writeFile(resolve(dist, '404.html'), layout({ assetVersion, path: '/404/', indexable: false, title: 'Page introuvable', description: 'Retrouvez les accompagnements de Christine Brethes.', body: `<section class="container page-hero compact"><p class="eyebrow">Page introuvable</p><h1>Retrouvons le chemin.</h1><p>Cette page n’existe pas ou a changé d’adresse.</p>${button('Revenir à l’accueil', '/')}</section>` }));
await mkdir(resolve(dist, 'styles'), { recursive: true });
await writeFile(resolve(dist, 'styles/site.css'), css.join('\n'));
await cp(resolve(root, 'src/scripts'), resolve(dist, 'scripts'), { recursive: true });
for (let index = 0; index < scriptNames.length; index++) {
  await writeFile(resolve(dist, 'scripts', scriptNames[index]), browserScripts[index].replace(/(['"])\.\/([a-z-]+\.js)\1/g, (_, quote, name) => `${quote}./${name}?v=${assetVersion}${quote}`));
}
await writeFile(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.domain}/sitemap.xml\n`);
await writeFile(resolve(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(({path})=>`<url><loc>${site.domain}${path}</loc></url>`).join('')}</urlset>\n`);
console.log(`${pages.length} pages + page 404 générées dans dist/.`);

// Compatibility redirect for existing bookmarks, including static previews.
await mkdir(resolve(dist, 'rendez-vous'), { recursive: true });
await writeFile(resolve(dist, 'rendez-vous/index.html'), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta http-equiv="refresh" content="0;url=/contact/"><link rel="canonical" href="'+site.domain+'/contact/"><title>Redirection vers Contact</title></head><body><p><a href="/contact/">Contacter Christine</a></p></body></html>');
