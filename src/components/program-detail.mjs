import { arrow, button, escape } from './ui.mjs';
import { site } from '../data/site.mjs';

function pairs(items) {
  return `<dl class="program-pairs">${items.map(([name, text]) =>
    `<div><dt>${escape(name)}</dt><dd>${escape(text)}</dd></div>`).join('')}</dl>`;
}

function coaching(program) {
  return `<h4>Deux chemins, un même accompagnement</h4>
    ${pairs([['Carrière', program.career], ['Santé & travail', program.health]])}
    <h4>Votre parcours</h4>
    <ol class="program-steps">${program.steps.map(([name, tools, practice]) =>
      `<li><strong>${escape(name)}</strong><br>${escape(tools)}${practice ? `<em>${escape(practice)}</em>` : ''}</li>`
    ).join('')}</ol>
    <h4>Avec quoi vous repartez</h4>
    <p>${escape(program.outcome)}</p>
    <aside class="care-note"><strong>${escape(program.support)}</strong><p>${escape(program.tools)}</p></aside>
    <p>Une approche intégrative associant coaching et méditation de pleine conscience.</p>
    <footer><p class="eyebrow">${escape(program.invitation)}</p>
      ${button('Je réserve mon entretien découverte', site.booking.url || '/contact/')}</footer>`;
}

function workshop(detail, formats) {
  return `<h4>Au fil de nos ateliers</h4>${pairs(detail.practices)}
    <h4>Deux formats au choix</h4>
    ${formats.map(format => `<div class="program-format">
      <strong>${escape(format.title)}</strong>
      <p>${escape(format.duration)} · ${escape(format.price)} € TTC par personne</p>
      <p>${escape(format.description)}</p></div>`).join('')}
    <aside class="care-note"><strong>${escape(detail.schedule)}</strong><p>${escape(detail.location)}</p></aside>`;
}

export function programDetail({ name, duration, detail, formats }) {
  if (!detail) return '';
  return `<details class="domain-disclosure">
    <summary class="text-link">${formats ? 'Découvrir les ateliers' : 'Voir le programme'} ${arrow}<span class="sr-only"> · ${escape(name)}</span></summary>
    <div class="domain-detail program-detail">
      <h3 data-domain-title>${escape(name)}</h3>
      <p class="eyebrow">${escape(detail.motto)}</p>
      <p class="program-title">${escape(detail.title)}</p>
      ${formats ? '' : `<p><strong>${escape(duration)}</strong> · Séances individuelles de 1 h 15</p>`}
      <p>${escape(detail.intro)}</p>
      ${formats ? workshop(detail, formats) : coaching(detail)}
    </div>
  </details>`;
}
