import { currentConsent, saveConsent, readPrivacyConfig } from './consent-state.js';

const INITIAL_DELAY = 400;
export function consentMarkup(active) {
  return `<div class="consent-copy"><h2 id="cookie-title">Vos choix de confidentialité</h2><p id="cookie-description">${active ? 'Avec votre accord, Google Analytics mesure l’audience du site pour l’améliorer. Aucun suivi publicitaire. ' : 'Aucun outil facultatif de mesure d’audience n’est actif. '}<a href="/confidentialite/">En savoir plus</a>.</p></div>
  ${active ? '<div class="consent-actions"><button type="button" class="button" data-consent="no">Tout refuser</button><button type="button" class="button" data-consent="yes">Tout accepter</button></div>' : '<div class="consent-actions consent-actions-single"><button type="button" class="button" data-consent-dismiss>Fermer</button></div>'}`;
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
  let trigger, timer, manuallyOpened = false;
  const updateClearance = () => {
    const bottom = parseFloat(getComputedStyle(banner).bottom) || 0;
    document.documentElement.style.setProperty('--consent-clearance', banner.hidden ? '0px' : Math.ceil(banner.offsetHeight + bottom + 8) + 'px');
  };
  if ('ResizeObserver' in window) new ResizeObserver(updateClearance).observe(banner);
  window.addEventListener('resize', updateClearance);
  function open(button) {
    if (button) { manuallyOpened = true; clearTimeout(timer); }
    trigger = button;
    banner.innerHTML = consentMarkup(active);
    banner.hidden = false;
    updateClearance();
    // An unsolicited banner must not steal focus or make the page inert.
    if (button) banner.querySelector('button').focus({ preventScroll: true });
  }
  function close(choice) {
    if (active && typeof choice === 'boolean') saveConsent(choice);
    banner.hidden = true;
    updateClearance();
    trigger?.focus({ preventScroll: true });
    trigger = undefined;
  }
  banner.addEventListener('click', event => {
    const choice = event.target.closest('[data-consent]');
    if (choice && active) close(choice.dataset.consent === 'yes');
    else if (!active && event.target.closest('[data-consent-dismiss]')) close();
  });
  // Escape can dismiss a manually reopened panel without changing a previous choice.
  banner.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (!active || currentConsent())) { event.preventDefault(); close(); }
  });
  document.querySelectorAll('[data-cookie-settings]').forEach(button => {
    button.addEventListener('click', () => open(button));
  });
  function scheduleInitialBanner() {
    if (!active || manuallyOpened || currentConsent()) return;
    timer = setTimeout(() => {
      if (!manuallyOpened && !currentConsent() && banner.hidden) open();
    }, INITIAL_DELAY);
  }
  if (document.readyState === 'complete') scheduleInitialBanner();
  else window.addEventListener('load', scheduleInitialBanner, { once: true });
}
if (typeof document !== 'undefined') initializeConsent();
