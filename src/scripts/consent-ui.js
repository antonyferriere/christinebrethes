import { currentConsent, saveConsent, readPrivacyConfig } from './consent-state.js';

export function consentMarkup(active, accepted = null) {
  const closeLabel = !active ? 'Fermer' : accepted === null ? 'Fermer et refuser les cookies facultatifs' : 'Fermer sans modifier mon choix';
  return `<button class="consent-close" type="button" data-consent-close aria-label="${closeLabel}" title="${closeLabel}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  <div class="consent-copy"><h2 id="cookie-title">Vos choix de confidentialité</h2><p id="cookie-description">${active ? 'Avec votre accord, Google Analytics mesure l’audience du site pour l’améliorer. Aucun suivi publicitaire. ' + (accepted === null ? 'Fermer vaut refus. ' : accepted ? 'Mesure d’audience acceptée. ' : 'Mesure d’audience refusée. ') : 'Aucun outil facultatif de mesure d’audience n’est actif. '}<a href="/confidentialite/">En savoir plus</a>.</p></div>
  ${active ? '<div class="consent-actions"><button type="button" class="button button-outline" data-consent="no">Tout refuser</button><button type="button" class="button button-outline" data-consent="yes">Tout accepter</button></div>' : ''}`;
}

export function initializeConsent() {
  const config = readPrivacyConfig();
  const active = Boolean(config.id || config.preview);
  const banner = document.createElement('section');
  banner.className = 'consent-banner';
  banner.hidden = true;
  banner.setAttribute('aria-labelledby', 'cookie-title');
  banner.setAttribute('aria-describedby', 'cookie-description');
  document.body.append(banner);
  let trigger;
  const updateClearance = () => {
    document.documentElement.style.setProperty('--consent-clearance', banner.hidden ? '0px' : Math.ceil(window.innerHeight - banner.getBoundingClientRect().top + 8) + 'px');
  };
  if ('ResizeObserver' in window) new ResizeObserver(updateClearance).observe(banner);
  window.addEventListener('resize', updateClearance);
  function open(button) {
    trigger = button;
    banner.innerHTML = consentMarkup(active, currentConsent()?.analytics ?? null);
    banner.hidden = false;
    updateClearance();
    // An unsolicited banner must not steal focus or make the page inert.
    if (button) banner.querySelector('[data-consent-close]').focus({ preventScroll: true });
  }
  function close(choice) {
    if (active && typeof choice === 'boolean') saveConsent(choice);
    else if (active && !currentConsent()) saveConsent(false);
    banner.hidden = true;
    updateClearance();
    trigger?.focus({ preventScroll: true });
    trigger = undefined;
  }
  banner.addEventListener('click', event => {
    const choice = event.target.closest('[data-consent]');
    if (choice && active) close(choice.dataset.consent === 'yes');
    else if (event.target.closest('[data-consent-close]')) close();
  });
  banner.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); close(); }
  });
  document.querySelectorAll('[data-cookie-settings]').forEach(button => {
    button.addEventListener('click', () => open(button));
  });
  if (active && !currentConsent()) open();
}
if (typeof document !== 'undefined') initializeConsent();
