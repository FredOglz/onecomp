# Bilan : l'option Web Components tient-elle sur les composants difficiles ?

| Champ    | Valeur                                                                                                                                 |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Date     | 7 décembre 2026                                                                                                                        |
| Question | Une seule implémentation (Web Components Stencil) compilée vers Angular, Angular + Ionic et React/Gatsby, ou deux librairies natives ? |
| Critère  | Si les tests 1 à 3 passent sans contournement lourd, l'option Web Components est retenue comme cible                                   |
| Détail   | Difficultés au fil de l'eau : `docs/journal.md` (section décembre 2026)                                                                |

## En bref

**Recommandation : retenir l'option Web Components comme cible**, avec Shadow DOM pour tous les composants, à quatre conditions listées en fin de document (dont une campagne Firefox / Safari / lecteurs d'écran avant engagement, que ce test n'a pas couverte).

| Test                    | Verdict                           | Contournement principal et coût                                                                                                                       |
| ----------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Select de formulaire | **Passe avec contournement**      | Libellé rendu dans le composant ; 2 propriétés d'API pour les bibliothèques de formulaires. Coût : léger, une fois pour toutes, intégré au contrat    |
| 2. Rendu serveur Gatsby | **Passe avec contournement**      | 3 réglages de build Gatsby (rendu asynchrone, exclusion de Babel, exclusion du module serveur). Coût : ~1 j de mise au point, une seule fois par site |
| 3. Angular + Ionic      | **Passe**                         | Thème Ionic généré depuis les tokens (script de 40 lignes) ; un bug Échap corrigé dans le composant                                                   |
| 4. Couche IA            | Vérifié (pas de verdict bloquant) | Storybook MCP : migration Storybook 11 nécessaire. Code Connect : fichiers modèles, pas le parseur HTML                                               |

Aucun contournement n'est « lourd » au sens du critère : aucun ne se paie à nouveau sur chaque écran, et aucun n'oblige à forker une dépendance.

---

## Test 1 : `onec-select`, composant de formulaire avec comportement

Livré : contrat `docs/contracts/select.md`, tokens `select.json` (+ 9 sémantiques), composant `packages/components/src/components/onec-select/`, stories « Expérimental/Select », 15 tests Playwright (`e2e/select.*.spec.ts`, `e2e/shadow-vs-scoped.spec.ts`), démos React et Angular mises à jour, vérifiées par `scripts/check-demo-forms.cjs`.

Aperçu : `apercus/select-4-themes.png` (fichiers du projet).

### Formulaires — passe avec contournement léger

| Point                               | Résultat                 | Preuve                                                                                                                                                                                                                          |
| ----------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formulaire natif (`formAssociated`) | Passe                    | `FormData` contient la valeur, `required` bloque l'envoi et donne le focus au champ, `reset` et `<fieldset disabled>` fonctionnent (test « formulaire natif »)                                                                  |
| Angular Reactive Forms              | Passe avec contournement | Value accessor généré par l'output target (`valueAccessorConfigs`) : `formControlName`, `setValue`, `disable`, `reset`, état touché. Mais l'accessor n'est pas exporté par le paquet généré : export manuel ajouté              |
| React contrôlé                      | Passe avec contournement | `value` + `onOnecChange` fonctionnent. Mais si React **refuse** un choix (n'actualise pas l'état), le composant garde sa propre valeur : affichage et état divergent. Corrigé par un événement annulable (`e.preventDefault()`) |
| Validation, `invalid`, reset        | Passe avec contournement | Le `form.reset()` d'Angular ne déclenche pas le reset natif : l'erreur restait affichée. Ajout de `validation="manual"` : la bibliothèque de formulaires possède l'état « touché »                                              |

Coût de ces contournements : deux propriétés d'API (`validation`, événement annulable) et une règle de doc par framework. C'est le type d'écart d'idiome qu'il faudra reproduire sur chaque champ (Input, Checkbox, Radio, Date…) : à écrire une fois dans un modèle de composant de formulaire, pas à redécouvrir.

### Accessibilité à travers le Shadow DOM — passe avec contournement

| Point                               | Résultat                                                                                                                                                                                                                                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pattern APG Select-Only Combobox    | Passe : ouverture (`↓ ↑ Entrée Espace Alt+↓ Début Fin`), navigation sans boucle, Page↑/↓, recherche par saisie, Échap, Tab qui choisit, options désactivées sautées, focus qui reste sur le champ (`aria-activedescendant`)                                                                                         |
| Annonce de la valeur et des erreurs | Passe dans l'arbre d'accessibilité de Chromium : `combobox "Ville": Lyon`, description « aide + erreur » via `aria-describedby`, `aria-invalid`, `aria-required`                                                                                                                                                    |
| Audit axe                           | 0 violation WCAG 2.2 AA, liste fermée et ouverte, dans les 4 thèmes                                                                                                                                                                                                                                                 |
| Libellé externe                     | **Ne traverse pas** : un `<label for>` ou un `aria-labelledby` posés sur l'hôte ne nomment pas le combobox interne (vérifié avec l'arbre d'accessibilité réel de Chromium 158). Contournement : propriété `label` rendue dans le composant (voie recommandée), et recopie du texte des libellés externes en secours |

`referenceTarget` (Chromium 152+, non disponible dans Firefox ni Safari, statut « Limited availability » ([web-features](https://web-platform-dx.github.io/web-features-explorer/features/referencetarget/))) ne résout pas notre cas : `label for` ne vise que des champs natifs, et un `aria-labelledby` posé sur l'hôte n'est pas transmis. Mesuré par la sonde `e2e/shadow-vs-scoped.spec.ts`.

### Shadow DOM ou mode `scoped` : recommandation Shadow DOM

Le même composant a été compilé en `scoped` pour comparer (essai retiré ensuite, résultats dans le journal) :

| Critère                                                          | Shadow DOM                           | `scoped` (DOM léger)                                                          |
| ---------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------- |
| `aria-labelledby` externe                                        | Ne traverse pas (recopie nécessaire) | Fonctionne si le composant le transmet à son champ interne                    |
| `label for` externe sur un `div role=combobox`                   | Non                                  | Non plus : `label for` ne vise que des champs natifs                          |
| Identifiants internes (`aria-controls`, `aria-activedescendant`) | Isolés par composant                 | **Dupliqués dans la page** : avec 3 Select, les 3 portaient le nom du premier |
| Styles de l'application                                          | Isolés                               | **Fuient** dans le composant (`label { text-transform }` appliqué)            |
| `formAssociated`                                                 | Oui                                  | Oui                                                                           |
| Rendu serveur                                                    | Shadow DOM déclaratif                | HTML simple                                                                   |

Le seul avantage du `scoped` (transmettre `aria-labelledby`) se paie par des identifiants à générer partout et une défense permanente contre les styles des trois applications. **Recommandation : Shadow DOM pour les composants de formulaire**, avec la règle « le libellé est une propriété du composant ». Seule exception à étudier plus tard : un composant qui doit encapsuler un `<input>` natif fourni par l'application.

### Liste déroulante — passe

API Popover (couche supérieure du document) + **Floating UI** (`@floating-ui/dom`, chargé à la première ouverture : 6,8 ko gzip dans le build Gatsby). Floating UI est retenu parce qu'il est sans framework, maintenu, et règle le retournement, le décalage au bord et la hauteur disponible en ~20 lignes ; le réécrire coûterait plus que son poids.

| Cas (story « Overlays »)                     | Résultat                                                              |
| -------------------------------------------- | --------------------------------------------------------------------- |
| Conteneur en `overflow: hidden`              | Passe : liste entière visible (`elementFromPoint` = le Select)        |
| Sous un élément en `z-index: 9999`           | Passe : la couche supérieure passe devant tout `z-index`              |
| Ancêtre transformé (cas des modales animées) | Passe                                                                 |
| Près du bord bas de l'écran                  | Passe : la liste se retourne au-dessus du champ et reste à l'écran    |
| Défilement                                   | La liste suit le champ ; elle se ferme quand le champ sort de l'écran |

### Thèmes — passe

56 nouveaux contrôles de contraste (texte 4,5:1, bordures et coche 3:1) dans les 4 thèmes, tous verts du premier coup (340 contrôles au total, `pnpm --filter @onec/tokens test`). Les sémantiques créés pour le Select (surface surélevée, texte atténué, bordure de champ, erreur, sélection) serviront aux autres champs.

---

## Test 2 : rendu serveur dans Gatsby

Livré : `apps/gatsby-demo` (Gatsby 5.16, React 19), sortie `dist-hydrate-script` de Stencil, wrappers React SSR (`@onec/react/ssr`), vérification `scripts/check-gatsby.cjs`. Aperçu sans JavaScript : `apercus/gatsby-sans-javascript.png`.

| Point                      | Résultat                                                                                                                                                          |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contenu dans le HTML (SEO) | Passe : libellé, options, texte du bouton présents dans le HTML brut ; 4 Shadow DOM déclaratifs ; page lisible et combobox nommé **sans JavaScript**              |
| Saut de mise en page       | Passe : CLS = 0, positions identiques avant et après hydratation                                                                                                  |
| Erreurs d'hydratation      | Passe : 0 erreur console après correction ; le Select est interactif après hydratation                                                                            |
| Poids ajouté               | +25,0 ko gzip (83 ko bruts) au chargement pour Button + Icon + Select + runtime Stencil + wrappers ; +6,8 ko gzip à la première ouverture du Select (Floating UI) |

Contournements (tous dans la configuration du site, une seule fois) :

1. Les wrappers React standard ne rendent **aucune prop** côté serveur (libellé et `name` absents du HTML). Il faut les wrappers SSR de l'output target (`hydrateModule`), conçus pour les Server Components de Next.js : ce sont des composants asynchrones, que `renderToString` n'attend pas. → `replaceRenderer` avec `prerenderToNodeStream` dans `gatsby-ssr.tsx`.
2. Le bundle navigateur tirait le module serveur de Stencil → `IgnorePlugin` dans `gatsby-node.ts`.
3. Avec pnpm, Babel transformait les classes des composants en ES5 (« Failed to construct 'HTMLElement' ») → paquets précompilés exclus de Babel.
4. Une propriété objet (`options`) n'existe pas dans le HTML → options en enfants `<option>` sur les pages statiques (le contrat le prévoit).

Point d'attention hors test : le rythme de maintenance de Gatsby est faible (dernière mineure, 5.16, en janvier 2026, qui ajoute le support de React 19 : [notes de version](https://www.gatsbyjs.com/docs/reference/release-notes/v5.16)). Les Web Components réduisent ce risque : ils s'insèrent aussi tels quels dans les gabarits du CMS, sans React.

---

## Test 3 : Angular + Ionic

Livré : `apps/ionic-demo` (Angular 22, Ionic 9, sans zone.js), thème Ionic généré `@onec/tokens/ionic`, vérification `scripts/check-ionic.cjs` (viewport mobile). Aperçu : `apercus/ionic-formulaire-et-modale.png`.

| Point                                       | Résultat                                                                                                                        |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Coexistence avec Ionic (Stencil aussi)      | Passe : deux runtimes Stencil, aucun conflit ni erreur                                                                          |
| Select dans `ion-content`                   | Passe : choix, Reactive Forms, la liste suit le défilement de `ion-content`                                                     |
| Select dans `ion-modal` (feuille à paliers) | Passe : liste au-dessus de la modale, valeur remontée au formulaire                                                             |
| Superposition des couches                   | Passe, après correction : Échap fermait aussi la modale (Ionic écoute Échap sur le document) → `stopPropagation` dans le Select |
| Thème Ionic alimenté par les mêmes tokens   | Passe : `ion-button` et `onec-button` ont exactement la même couleur dans les 4 thèmes (écart 0)                                |

Limite : Ionic veut ses couleurs aussi en triplets RVB, d'où un thème **généré** plutôt qu'un simple renvoi vers les variables `--onec-*`. Et la parenté s'arrête aux couleurs : les composants Ionic gardent leur forme (capitales, ombres en Material). Une app mixte doit choisir : champs et boutons onec, Ionic pour la structure (navigation, modales, listes).

---

## Test 4 : couche IA

### Storybook MCP et `@storybook/web-components-vite`

**Oui, sur option, avec Storybook 11.** Les outils de documentation du MCP (`docs-list`, `docs-show`…) exigent un « components manifest ». Pour `@storybook/web-components-vite`, il n'est pas généré par défaut : il faut activer `componentsManifest` ; les frameworks React, Angular (Vite), Vue et Svelte l'ont par défaut ([Storybook, Manifests, v11](https://storybook.js.org/docs/ai/manifests)). Sans manifest, les autres outils (aperçu des stories, tests) restent disponibles ([Storybook MCP, API](https://storybook.js.org/docs/ai/mcp/api)). La page de l'addon liste « Web Components » parmi les renderers ([addon-mcp](https://storybook.js.org/addons/@storybook/addon-mcp)).

Pour onecomp : `@storybook/addon-mcp` 11.0.2 exige `storybook ^11.0.2` (registre npm, vérifié le 7 décembre 2026) ; le repo est en 10.6.9. Migration à prévoir (~0,5 j), non faite ici.

### Code Connect pour HTML / Web Components

**Le parseur HTML n'est jamais sorti de preview, et il est abandonné.** Il a été ajouté en v1.1.0 (septembre 2024) avec la mention « HTML support for Code Connect is in preview ». Depuis la v2.0.0 (18 août 2026), les parseurs par framework ne sont plus maintenus : « Template files are now the only actively maintained way of using Code Connect » ([changelog Code Connect](https://releases.sh/figma/figma-code-connect/changelog) ; le guide HTML est classé « Legacy » : [Figma, Connecting Web components](https://developers.figma.com/docs/code-connect/html)).

La voie actuelle, les **fichiers modèles**, est indépendante du framework ([Figma, Code Connect](https://developers.figma.com/docs/code-connect)) : on y écrit le snippet voulu. **Relier Code Connect aux wrappers React générés est donc possible** (snippet `import { OnecSelect } from '@onec/react'`), comme au HTML.

Changement important pour ce projet : Code Connect est désormais disponible sur le plan **Professional**, limité à une bibliothèque et **un seul framework** (même source). La note de P0 « plan Pro : pas de Code Connect » n'est plus vraie. Il faudra choisir React ou HTML pour Dev Mode ; Organization lève la limite.

### Un agent génère un écran de formulaire

Un agent (Claude Sonnet, contexte vierge) n'a reçu que `AGENTS.md`, le contrat et `docs.json`. Résultat (`docs/essais/agent-formulaire/`) :

- React contrôlé et Angular Reactive Forms **corrects du premier coup** : compilation stricte, envoi vide refusé avec erreur, option désactivée, clavier, envoi, réinitialisation, erreur à la perte de focus. 0 erreur console.
- Il a bien appliqué les règles non évidentes (`validation="manual"`, `SelectValueAccessor`, reset Angular manuel).
- Il a relevé 11 ambiguïtés. Corrigées tout de suite : libellé externe décrit de trois façons différentes, AGENTS.md qui parlait d'un seul composant, import des tokens avec un bundler, option désactivée en HTML. Restent à traiter : liste exhaustive des exports par paquet, comportement du reset natif en React contrôlé, retour à « aucune valeur » sur un champ facultatif.

Conclusion : `docs.json` + contrat + AGENTS.md suffisent à un agent ; la qualité dépend surtout du contrat. Les contournements d'idiome du test 1 doivent y être écrits noir sur blanc, sinon l'agent les ignore.

---

## Temps réel et estimation

| Test      | Estimation | Temps réel (agent) | Temps perdu en contournements (journal) |
| --------- | ---------- | ------------------ | --------------------------------------- |
| 1. Select | 1,5 j      | ~20 min            | ~1 h                                    |
| 2. Gatsby | 0,5 j      | ~10 min            | ~55 min                                 |
| 3. Ionic  | 0,5 j      | ~5 min             | ~20 min                                 |
| 4. IA     | 0,25 j     | ~5 min             | —                                       |
| Bilan     | 0,25 j     | ~10 min            | —                                       |
| **Total** | **3 j**    | **~50 min**        | **~2 h 15**                             |

Le temps réel est celui d'un agent, pas d'un designer ou d'un développeur : il ne se compare pas directement à l'estimation. Le chiffre utile pour le chiffrage client est la colonne « temps perdu », exprimée en équivalent humain comme pour le Button : environ un tiers du temps perdu est de la **configuration d'outillage** (Gatsby, pnpm, Babel), deux tiers des **écarts d'idiome** entre le Web Component et chaque framework. Pour un développeur expérimenté, l'ordre de grandeur réaliste reste celui de l'estimation (2 à 3 j), dont ~0,5 j de contournements.

---

## Coût comparé à deux librairies natives

Hypothèse de l'alternative : Angular Material / CDK pour les deux apps Angular, une base headless (type React Aria ou Radix) pour le site React. Les tokens sont communs dans les deux options.

| Poste                                                                | Web Components (1 implémentation)                                                                                                                                                                                                        | Deux librairies natives                                                                                                                                     |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Composants simples** (Button, Badge, Tag, Card…)                   | 1 composant + wrappers générés gratuits, 1 jeu de tests, 1 Storybook                                                                                                                                                                     | 2 implémentations, 2 jeux de tests, 2 docs                                                                                                                  |
| → écart                                                              | **≈ 40 % moins cher**                                                                                                                                                                                                                    |                                                                                                                                                             |
| **Composants à comportement** (Select, Combobox, Date, Dialog, Tabs) | Comportement et accessibilité **écrits à la main** (pas de CDK ni de headless réutilisable dans un Shadow DOM) ; le Select fait ~590 lignes commentaires compris. Une couche d'intégration par framework (value accessor, contrôlé, SSR) | 2 intégrations d'une base éprouvée (CDK, React Aria) : le comportement est fourni, il reste le style et l'API, deux fois                                    |
| → écart                                                              | **Équivalent à ≈ 20 % moins cher** par composant, mais le risque d'accessibilité est porté par l'équipe                                                                                                                                  | Risque d'accessibilité porté par des bibliothèques maintenues                                                                                               |
| **Coûts fixes**                                                      | Rendu serveur (~1 j par site), thème Ionic généré, modèle de composant de formulaire, tests multi-navigateurs plus lourds (limites ARIA du Shadow DOM)                                                                                   | Synchronisation permanente des deux librairies : chaque évolution de contrat se fait deux fois, avec des écarts visuels et de comportement qui s'accumulent |
| **Figma / IA**                                                       | Un seul snippet par composant (Code Connect, fichiers modèles) ; un seul `docs.json`                                                                                                                                                     | Deux bibliothèques à relier (plan Organization requis pour deux frameworks)                                                                                 |

Lecture : l'option Web Components gagne nettement sur les composants simples, qui sont la majorité d'un design system ; elle gagne de peu sur les composants à comportement, en échange d'un risque d'accessibilité à maîtriser soi-même. Les composants composés par l'application (`<onec-tabs>` + `<onec-tab>` enfants, menus) seront les plus délicats : les références ARIA entre l'hôte et ses enfants butent sur la même frontière que le libellé externe. À prototyper tôt.

---

## Recommandation

**Retenir l'option Web Components comme cible.** Les tests 1 à 3 passent ; les contournements sont légers et se paient une fois (deux propriétés d'API, trois réglages de build Gatsby, un thème Ionic généré). Le seul vrai bug trouvé (Échap dans une modale Ionic) s'est corrigé en une ligne.

Conditions :

1. **Shadow DOM partout, libellé en propriété** : règle de contrat pour tous les champs ; ne jamais compter sur `<label for>` ou `aria-labelledby` externes.
2. **Un modèle de composant de formulaire** reprenant les solutions du Select (`formAssociated`, `validation="manual"`, événement annulable, options en enfants pour le rendu serveur, Échap qui ne remonte pas), documenté dans le contrat pour que les agents l'appliquent.
3. **Campagne de vérification avant engagement** (≈ 2 j) : ce test n'a tourné que dans Chromium et avec l'arbre d'accessibilité, sans lecteur d'écran réel. À faire : Firefox, Safari et iOS (Popover, `ElementInternals`), NVDA, VoiceOver macOS et iOS sur le Select ; prototype d'un composant composé (Tabs) pour mesurer la limite ARIA.
4. **Outillage IA** : migration Storybook 11 (`componentsManifest` activé) pour brancher le MCP ; Code Connect par fichiers modèles, framework unique au choix sur le plan Professional.

Si la campagne du point 3 révèle un blocage dans Safari ou avec VoiceOver sur les composants à comportement, l'option de repli n'est pas les deux librairies natives complètes, mais un **mixte** : Web Components pour les composants simples et les tokens, intégrations natives (CDK, headless React) pour les quelques composants à comportement concernés.
