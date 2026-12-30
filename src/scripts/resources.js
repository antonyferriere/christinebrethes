const source = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vScF_vwi0pgPYf1dQgDMRqY4UPI2S9UtLmMWC3LZbO50VCK3Aiy68URdtTjda1E-eAllkWQF_9UrYg9/pub?gid=1860771940&single=true&output=csv';

// Google CSV preserves commas, doubled quotes and newlines inside quoted fields.
function rows(csv) {
  const result = [];
  let row = [], value = '', quoted = false;
  const input = csv.replace(/\r\n?/g, '\n') + '\n';
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (char === '"') {
      if (quoted && input[i + 1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (char === ',' || char === '\n')) {
      row.push(value.trim());
      value = '';
      if (char === '\n') { result.push(row); row = []; }
    } else value += char;
  }
  return result;
}

export function parsePosts(csv) {
  const [header, ...data] = rows(csv);
  if (header?.slice(0, 5).join('|') !== 'Date|Thème|Titre|Extrait|Lien LinkedIn') return [];
  const posts = [];
  for (const row of data) {
    const fields = row.slice(0, 5);
    if (fields.length !== 5 || fields.some(field => !field)) continue;
    const [date, topic, title, excerpt, url] = fields;
    if (!/^https:\/\/(?:(?:www\.)?linkedin\.com\/(?:posts|feed\/update)\/[^\s]+|lnkd\.in\/p\/[\w-]+\/?(?:\?[^\s]*)?)$/i.test(url)) continue;
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date) continue;
    posts.push({ date, topic, title, excerpt, url });
    if (posts.length === 4) break;
  }
  return posts;
}

const dates = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

function card(post) {
  const article = document.createElement('article');
  function add(tag, text, className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    article.append(node);
    return node;
  }
  const meta = add('p', post.topic + ' · ', 'eyebrow');
  const time = document.createElement('time');
  time.dateTime = post.date;
  time.textContent = dates.format(new Date(post.date));
  meta.append(time);
  add('h3', post.title);
  add('p', post.excerpt);
  const link = add('a', 'Lire sur LinkedIn ↗', 'text-link');
  link.href = post.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', 'Lire sur LinkedIn – ' + post.title);
  return article;
}

// Columns F:K in the same public CSV. Missing or broken data keeps the static fallback.
// A valid header without selected studies means the editor explicitly cleared the list.
export function parseStudies(csv) {
  const [header, ...data] = rows(csv);
  if (header?.slice(5, 11).join('|') !== 'Titre scientifique|Auteurs|Année|Revue|Résumé|URL directe') return null;
  const studies = [];
  let hasContent = false;
  for (const row of data) {
    const fields = row.slice(5, 11);
    if (!fields.some(Boolean)) continue;
    hasContent = true;
    if (fields.length !== 6 || !fields.every(Boolean)) continue;
    const [title, authors, year, journal, summary, link] = fields;
    if (!/^\d{4}$/.test(year) || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/[^\s]+$/i.test(link)) continue;
    let url;
    try { url = new URL(link); } catch { continue; }
    studies.push({ title, authors, year, journal, summary, url: url.href });
  }
  return hasContent && !studies.length ? null : studies;
}

function reference(study) {
  const item = document.createElement('li');
  const article = document.createElement('article');
  item.append(article);
  const title = document.createElement('h3');
  title.textContent = study.title;
  const byline = document.createElement('p');
  const journal = document.createElement('cite');
  journal.textContent = study.journal;
  byline.append(study.authors + ' · ' + study.year + ' · ', journal);
  const summary = document.createElement('p');
  summary.textContent = study.summary;
  const link = document.createElement('a');
  link.href = study.url;
  link.className = 'text-link';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Consulter la publication ↗';
  link.setAttribute('aria-label', 'Consulter la publication – ' + study.title);
  article.append(title, byline, summary, link);
  return item;
}

export async function loadPosts(grid) {
  try {
    const response = await fetch(source, {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return;
    const csv = await response.text();
    const posts = parsePosts(csv);
    if (posts.length) grid.replaceChildren(...posts.map(card));
    const studies = parseStudies(csv);
    const list = document.querySelector('#publications-scientifiques ol');
    if (studies !== null && list) {
      list.replaceChildren(...studies.map(reference));
      if (!studies.length) {
        const message = document.createElement('li');
        message.textContent = 'Aucune publication sélectionnée pour le moment.';
        list.append(message);
      }
    }
  } catch {
    // The static profile link and studies remain available offline.
  }
}
