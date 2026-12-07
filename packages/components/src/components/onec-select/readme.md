# onec-select



<!-- Auto Generated Below -->


## Overview

Choisit une valeur dans une liste courte et fermée, dans un formulaire.
Pattern ARIA « Select-Only Combobox ». Contrat : `docs/contracts/select.md`.

Les options viennent de la propriété `options` ou, à défaut, des enfants `<option>`.

## Properties

| Property      | Attribute     | Description                                                                                                                                                                                                      | Type                             | Default     |
| ------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ----------- |
| `disabled`    | `disabled`    | Désactive le champ.                                                                                                                                                                                              | `boolean`                        | `false`     |
| `errorText`   | `error-text`  | Message d'erreur. Sans lui, le message natif du navigateur.                                                                                                                                                      | `string`                         | `undefined` |
| `helperText`  | `helper-text` | Texte d'aide sous le champ.                                                                                                                                                                                      | `string`                         | `undefined` |
| `invalid`     | `invalid`     | Force l'état invalide (validation pilotée par l'application).                                                                                                                                                    | `boolean`                        | `false`     |
| `label`       | `label`       | Libellé visible. Obligatoire. Un `<label for>` externe est recopié en secours, mais ne suit pas ses modifications : préférer cette propriété.                                                                    | `string`                         | `undefined` |
| `name`        | `name`        | Nom envoyé avec le formulaire.                                                                                                                                                                                   | `string`                         | `undefined` |
| `options`     | --            | Options. À défaut, le composant lit ses enfants `<option>`.                                                                                                                                                      | `SelectOption[]`                 | `undefined` |
| `placeholder` | `placeholder` | Texte affiché quand aucune valeur n'est choisie.                                                                                                                                                                 | `string`                         | `undefined` |
| `required`    | `required`    | Une valeur est obligatoire.                                                                                                                                                                                      | `boolean`                        | `false`     |
| `size`        | `size`        | Hauteur : 32, 40 ou 48 px.                                                                                                                                                                                       | `"large" \| "medium" \| "small"` | `'medium'`  |
| `validation`  | `validation`  | Qui affiche l'erreur. `auto` : le composant, après soumission ou perte de focus. `manual` : seulement `invalid`, posé par l'application (Reactive Forms, React Hook Form…), qui possède alors l'état « touché ». | `"auto" \| "manual"`             | `'auto'`    |
| `value`       | `value`       | Valeur choisie. Chaîne vide : aucune valeur.                                                                                                                                                                     | `string`                         | `''`        |


## Events

| Event        | Description                                                                                                                                                              | Type                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| `onecBlur`   | Le champ a perdu le focus.                                                                                                                                               | `CustomEvent<void>`               |
| `onecChange` | L'utilisateur a choisi une valeur. Jamais émis quand `value` change par le code. Annulable : `preventDefault()` rétablit la valeur précédente (usage contrôlé en React). | `CustomEvent<SelectChangeDetail>` |


## Methods

### `checkValidity() => Promise<boolean>`



#### Returns

Type: `Promise<boolean>`



### `reportValidity() => Promise<boolean>`



#### Returns

Type: `Promise<boolean>`



### `setFocus() => Promise<void>`



#### Returns

Type: `Promise<void>`




## Shadow Parts

| Part                | Description                               |
| ------------------- | ----------------------------------------- |
| `"error"`           | Le message d'erreur.                      |
| `"helper"`          | Le texte d'aide.                          |
| `"label"`           | Le libellé.                               |
| `"listbox"`         | La liste des options (couche supérieure). |
| `"option"`          | Une option.                               |
| `"option-selected"` | L'option choisie.                         |
| `"trigger"`         | Le champ (role combobox).                 |
| `"value"`           | Le texte de la valeur ou du placeholder.  |


## Dependencies

### Depends on

- [onec-icon](../onec-icon)

### Graph
```mermaid
graph TD;
  onec-select --> onec-icon
  style onec-select fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------


