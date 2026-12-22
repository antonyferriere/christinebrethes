import { pageHero } from '../components/page-hero.mjs';
import { scientificReferencesSection } from '../components/scientific-references.mjs';
import { site } from '../data/site.mjs';

export function resourcesPage() {
  return `<div class="editorial-page">
    ${pageHero('ressources', `<p class="eyebrow">Pour aller plus loin</p>
      <h1>Regards &amp; ressources</h1>
      <p class="lede">Des réflexions et des éclairages pour mieux comprendre les liens entre santé, travail et équilibre personnel.</p>`)}
    <section class="section container" aria-labelledby="partages">
      <p class="eyebrow">Au fil de mes réflexions</p>
      <h2 id="partages">Mes partages sur LinkedIn</h2>
      <p>Sur LinkedIn, je partage mes réflexions sur les transitions professionnelles, la santé au travail et la pleine conscience.</p>
      <div class="resource-grid" data-posts aria-live="polite"></div>
      <div class="review-link"><a class="button button-outline" href="${site.linkedin}">Retrouver toutes mes publications sur LinkedIn ↗</a></div>
    </section>
    ${scientificReferencesSection()}
  </div>`;
}
