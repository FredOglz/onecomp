# Contrat de composant : Select

| Champ              | Valeur                                                     |
| ------------------ | ---------------------------------------------------------- |
| Statut             | Expérimental (test de l'option Web Components)             |
| Version du contrat | 0.1.0                                                      |
| Balise             | `<onec-select>`                                            |
| Pattern ARIA       | APG « Select-Only Combobox »                               |
| Composant Figma    | Hors périmètre du test (pas d'export Figma pour le Select) |

Ce contrat est la source de vérité du Select. Il sert d'abord à tester si un composant de formulaire avec comportement tient dans l'option « une implémentation Web Component, deux stacks » (voir `docs/bilan-option-web-components.md`).

---

## 1. Rôle

Le Select permet de choisir **une** valeur dans une liste courte et fermée (jusqu'à une vingtaine d'options), dans un formulaire.

**À utiliser** pour un choix unique parmi des options connues. **À ne pas utiliser** pour un choix multiple, une liste longue qui demande une recherche (futur Combobox avec saisie), ou un choix entre 2 ou 3 options toujours visibles (boutons radio).

## 2. Anatomie

```
Libellé *                          ← label (obligatoire)
┌──────────────────────────────┐
│ Valeur ou placeholder      ⌄ │   ← trigger (role="combobox")
└──────────────────────────────┘
Texte d'aide                        ← helper (facultatif)
⚠ Message d'erreur                  ← error (si invalide)

┌──────────────────────────────┐
│ Option 1                     │   ← listbox (couche supérieure, popover)
│ Option 2                  ✓  │   ← option sélectionnée
│ Option 3 (désactivée)        │
└──────────────────────────────┘
```

| Élément   | Part CSS  | Description                                                       |
| --------- | --------- | ----------------------------------------------------------------- |
| `label`   | `label`   | Libellé visible, toujours présent, rendu dans le composant        |
| `trigger` | `trigger` | Champ focalisable qui affiche la valeur et ouvre la liste         |
| `listbox` | `listbox` | Liste des options, affichée dans la couche supérieure du document |
| `option`  | `option`  | Une option ; `option-selected` pour celle qui est choisie         |
| `helper`  | `helper`  | Texte d'aide sous le champ                                        |
| `error`   | `error`   | Message d'erreur, affiché seulement si le champ est invalide      |

## 3. API

### Propriétés et attributs

| Propriété     | Attribut      | Type                             | Défaut     | Description                                                                                                                                  |
| ------------- | ------------- | -------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`       | `label`       | `string`                         | —          | Libellé visible. Obligatoire (sinon : libellé externe, voir § 6)                                                                             |
| `value`       | `value`       | `string`                         | `''`       | Valeur choisie. `''` = aucune                                                                                                                |
| `options`     | —             | `{ value, label, disabled? }[]`  | —          | Options (propriété JS). À défaut, le composant lit ses enfants `<option>`                                                                    |
| `placeholder` | `placeholder` | `string`                         | —          | Texte affiché quand aucune valeur n'est choisie                                                                                              |
| `name`        | `name`        | `string`                         | —          | Nom envoyé avec le formulaire                                                                                                                |
| `required`    | `required`    | `boolean`                        | `false`    | Une valeur est obligatoire                                                                                                                   |
| `disabled`    | `disabled`    | `boolean`                        | `false`    | Désactive le champ (suit aussi un `<fieldset disabled>` parent)                                                                              |
| `invalid`     | `invalid`     | `boolean`                        | `false`    | Force l'état invalide (validation pilotée par l'application)                                                                                 |
| `errorText`   | `error-text`  | `string`                         | —          | Message d'erreur. Si absent, message natif du navigateur                                                                                     |
| `helperText`  | `helper-text` | `string`                         | —          | Texte d'aide                                                                                                                                 |
| `validation`  | `validation`  | `'auto' \| 'manual'`             | `'auto'`   | `auto` : le composant affiche l'erreur après soumission ou perte de focus. `manual` : seul `invalid` l'affiche (bibliothèque de formulaires) |
| `size`        | `size`        | `'small' \| 'medium' \| 'large'` | `'medium'` | Hauteur du champ : 32, 40 ou 48 px, comme le Button                                                                                          |

Pas de `multiple` ni de recherche : ce sont d'autres composants.

### Événements

| Événement    | Détail              | Quand                                                                                                                                                |
| ------------ | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onecChange` | `{ value: string }` | L'utilisateur choisit une valeur (jamais sur un changement de `value` par le code). **Annulable** : `preventDefault()` rétablit la valeur précédente |
| `onecBlur`   | —                   | Le champ perd le focus (sert au « touché » des formulaires)                                                                                          |

Les noms préfixés évitent la confusion avec le `change` natif, qui ne traverse pas le Shadow DOM de la même façon partout. React : `onOnecChange`. Angular : `(onecChange)`, ou `formControlName` grâce au value accessor généré.

### Méthodes

| Méthode            | Effet                                     |
| ------------------ | ----------------------------------------- |
| `setFocus()`       | Donne le focus au champ                   |
| `checkValidity()`  | Renvoie la validité, comme un champ natif |
| `reportValidity()` | Idem, et affiche l'erreur                 |

## 4. Formulaires

- Composant **associé aux formulaires** (`formAssociated`, `ElementInternals`) : `name` et `value` partent avec le `FormData`, `required` bloque la soumission, `form.reset()` remet la valeur initiale, `<fieldset disabled>` le désactive.
- L'état invalide s'affiche après une tentative de soumission ou après que le champ a été touché (perte de focus), jamais au premier affichage. `invalid` permet à l'application d'imposer l'état (Reactive Forms, validation serveur).
- Angular : `formControlName` / `[formControl]` / `ngModel` fonctionnent via le value accessor généré par l'output target (événement `onecChange`, propriété `value`). Importer `SelectValueAccessor` depuis `@onec/angular` (ou `ONEC_COMPONENTS`). Poser `validation="manual"` et `[invalid]="ctrl.invalid && ctrl.touched"` : Angular possède l'état « touché », et `form.reset()` d'Angular ne passe pas par le reset natif.
- React : usage contrôlé `value` + `onOnecChange` (+ `validation="manual"` et `invalid`). Le composant met sa valeur à jour lui-même avant l'événement ; pour **refuser** un choix, appeler `event.preventDefault()` au lieu de ne pas mettre l'état à jour. Ou usage non contrôlé dans un `<form>` natif.

## 5. Comportement clavier (APG Select-Only Combobox)

| Touche (liste fermée)             | Effet                                                         |
| --------------------------------- | ------------------------------------------------------------- |
| `↓` `↑` `Entrée` `Espace` `Alt+↓` | Ouvre la liste sur l'option choisie (ou la première)          |
| `Début` / `Fin`                   | Ouvre la liste sur la première / dernière option              |
| Caractère imprimable              | Ouvre et active la première option qui commence par la saisie |

| Touche (liste ouverte)        | Effet                                                      |
| ----------------------------- | ---------------------------------------------------------- |
| `↓` / `↑`                     | Option suivante / précédente (sans boucler)                |
| `Début` / `Fin`               | Première / dernière option                                 |
| `Page↑` / `Page↓`             | 10 options plus haut / plus bas                            |
| `Entrée` / `Espace` / `Alt+↑` | Choisit l'option active et ferme                           |
| `Échap`                       | Ferme sans changer la valeur                               |
| `Tab`                         | Choisit l'option active, ferme, et laisse le focus avancer |
| Caractères                    | Recherche par saisie (mémoire de 500 ms)                   |

Le focus reste sur le champ ; l'option active est désignée par `aria-activedescendant`. Les options désactivées sont sautées.

## 6. Accessibilité

- Champ : `role="combobox"`, `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `aria-labelledby` (libellé), `aria-describedby` (aide puis erreur), `aria-invalid`, `aria-required`, `aria-disabled`.
- Liste : `role="listbox"`, options `role="option"` avec `aria-selected`.
- **Libellé** : `label` est la voie recommandée. Un `<label for>` ou un `aria-labelledby` posés **à l'extérieur** visent l'hôte, pas le champ interne dans le Shadow DOM : le composant recopie alors leur texte dans son libellé interne (contournement, voir bilan). Sans aucun libellé : avertissement en console.
- Erreur : le message est relié par `aria-describedby` et lu au focus ; à la soumission invalide, le navigateur donne le focus au premier champ invalide.
- Couleurs : contraste AA dans les 4 thèmes, contrôlé par `pnpm --filter @onec/tokens test` (texte 4,5:1, bordures et coche 3:1).
- Cible tactile : 32 px minimum (taille `small`), 40 px par défaut.

## 7. Liste déroulante

- Affichée avec l'**API Popover** (`popover="manual"`) : elle passe dans la couche supérieure du document, au-dessus de tout `z-index`, et n'est pas coupée par un ancêtre en `overflow: hidden` ni décalée par un ancêtre transformé.
- Positionnée par **Floating UI** (`@floating-ui/dom`, ~3 ko gzip) : sous le champ, retournée au-dessus près du bord bas, décalée pour rester à l'écran, largeur au moins égale au champ, hauteur limitée à l'espace disponible.
- Se ferme au clic extérieur, à `Échap`, à la perte de focus, et quand le champ sort de l'écran par défilement.

## 8. Tokens

`--onec-select-*` (fichier `packages/tokens/src/components/select.json`), tous reliés à des sémantiques. Nouveaux sémantiques ajoutés pour ce composant : `color.surface.raised`, `color.text.subtle`, `color.border.field(-hover)`, `color.feedback.error.*`, `color.selection.*`, `color.hover.fill`, `size.overlay.max-height`, `space.overlay.offset`, `font.weight.body`.

## 9. Hors périmètre

Sélection multiple, recherche dans la liste, groupes d'options, options riches (icône, description), chargement asynchrone, export Figma.
