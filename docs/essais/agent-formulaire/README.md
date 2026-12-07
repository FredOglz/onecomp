# Essai : un agent génère un formulaire avec le Select

Test 4 du bilan (`docs/bilan-option-web-components.md`). Un agent (Claude Sonnet, contexte vierge) a reçu **uniquement** `AGENTS.md`, `docs/contracts/select.md` et `packages/components/dist/docs.json`, avec la consigne d'écrire un écran « Demande de rappel » en React (contrôlé) puis en Angular (Reactive Forms).

Fichiers produits, non retouchés : `CallbackForm.tsx`, `callback-form.component.ts`, `callback-form.component.html`.

Vérification (hors agent) : les fichiers ont été placés dans `apps/react-demo` et `apps/angular-demo` (seule modification : le sélecteur Angular renommé `app-root` pour l'amorçage), compilés (`tsc` strict, `strictTemplates`) puis testés dans Chromium :

| Scénario                                              | React | Angular |
| ----------------------------------------------------- | ----- | ------- |
| Compilation stricte                                   | oui   | oui     |
| Envoi vide : erreur affichée et reliée                | oui   | oui     |
| Option désactivée non sélectionnable                  | oui   | oui     |
| Choix au clavier                                      | oui   | oui     |
| Envoi valide : `{"motif":"facture","creneau":"soir"}` | oui   | oui     |
| Réinitialisation (valeur par défaut, erreur effacée)  | oui   | oui     |
| Erreur après perte de focus                           | oui   | oui     |
| Erreurs console                                       | 0     | 0       |

Les ambiguïtés relevées par l'agent sont résumées dans le bilan ; les plus simples ont été corrigées dans `AGENTS.md`.
