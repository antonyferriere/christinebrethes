# GLOBAL-04 — Consentement

Une seule finalité facultative : mesure d'audience, donc pas de bouton Personnaliser artificiel. Acceptation et refus de même importance visuelle (deux boutons pleins) et même nombre de clics. Bandeau fixe non modal, sans blocage de la navigation ; apparition 400 ms après le chargement complet, animation de 480 ms respectant la préférence de mouvement réduit ; pas de croix ni d’état de choix affiché. La navigation reste possible sans choisir. Escape dans le bandeau conserve le choix existant lors d’une réouverture. Aucune case précochée. Choix local cb-consent-v1 pendant six mois calendaires ; données corrompues, futures ou expirées ignorées. Les quatre états Consent Mode v2 sont définis dans le contrat commun, publicité toujours refusée. Le gestionnaire n'importe jamais Analytics : événement cb:consent, lecture partagée et stockage synchronisent les deux modules sans circularité.

Sans identifiant GA valide, aucun affichage automatique. Le bouton footer reste disponible et explique qu'aucun outil facultatif n'est actif. CONSENT_PREVIEW=true permet de tester le dialogue sans GA en préproduction (ignoré avec NODE_ENV=production, --production ou productionReady). En production, le workflow définit par défaut G-5697087JK8 ; la variable GA_MEASUREMENT_ID permet une surcharge ou la désactivation (disabled). Hors production, aucun identifiant réel par défaut. Identifiants de test : ANALYTICS_ENV=development et GA_DEV_MEASUREMENT_ID. Le fichier .env.example n'est pas chargé automatiquement.

## Recette avant activation

- Sans configuration : pas de dialogue automatique ni requête Google ; Gestion des cookies reste accessible.
- Preview : tester Tab, Shift+Tab, Entrée, Escape après réouverture et retour du focus après ouverture manuelle ; aucune capture du focus ni fond inerte. Vérifier mobile/tablette/ordinateur et position fixe au scroll.
- Refus : aucune requête Analytics, choix conservé après navigation et six mois.
- Accord : avec GLOBAL-03 et propriété de test, script uniquement après clic et un page_view.
- Retrait depuis le footer : choix refusé, purge cookies GA accessibles, arrêt immédiat et rechargement sans script par GLOBAL-03. Vérifier aussi un autre onglet et un choix expiré.
- Sans stockage disponible, le choix s'applique à la page courante ; il sera demandé à nouveau sur une autre page.

La CI exécute les tests Node et un contrôle Chromium à cinq tailles de fenêtre avec captures et balise GA simulée. La vérification visuelle des captures, la purge et les payloads réseau Google réels restent nécessaires avant mise en production.

## Validation Christine

Valider identité et coordonnées du responsable, durées de conservation des demandes/messages et journaux d'hébergement, configuration effective de la propriété GA, destinataires, transferts et garanties. La page Confidentialité adapte l'information à la présence effective d'un identifiant et signale les points encore à valider. Ne pas considérer cette préparation comme une certification juridique de conformité.

## Fusion

GLOBAL-04 et GLOBAL-03 partent toutes deux de dev et embarquent le même contrat consent-state.js, privacy-config.mjs, .env.example et test privacy-state. Conserver une seule version commune, les deux imports main.js et la modification CSP propre à GLOBAL-03. Fusion recommandée : GLOBAL-04 puis GLOBAL-03. Ces deux modules sont maintenant intégrés dans dev. L’activation de production reste conditionnée à la recette conjointe et à la validation de la configuration Google avant fusion/déploiement.

Sources : https://www.cnil.fr/fr/cookies-et-autres-traceurs/que-dit-la-loi ; https://www.cnil.fr/fr/cnil-direct/question/cookies-si-jai-refuse-ses-cookies-un-site-web-peut-il-me-redemander-de-les ; https://developers.google.com/tag-platform/security/guides/consent .
