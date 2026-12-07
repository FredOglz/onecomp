import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Sonde indépendante de Stencil : comment un libellé externe atteint-il un combobox (div role=combobox)
// rendu dans un Shadow DOM, comparé à un rendu dans le DOM léger (mode « scoped » de Stencil) ?
// Elle mesure la plateforme, pas notre composant : c'est la base de la recommandation du bilan.

const PAGE = `
<span id="t1">Shadow, aria-labelledby sur l'hôte</span>
<x-shadow aria-labelledby="t1"></x-shadow>

<span id="t2">Shadow + referenceTarget, aria-labelledby sur l'hôte</span>
<x-shadow ref aria-labelledby="t2"></x-shadow>

<label for="h3">Shadow + referenceTarget, label for sur l'hôte</label>
<x-shadow ref id="h3"></x-shadow>

<span id="t4">Light, aria-labelledby recopié sur le champ interne</span>
<x-light aria-labelledby="t4"></x-light>

<label for="in5">Light, label for sur le champ interne</label>
<x-light inner-id="in5"></x-light>

<script>
  const box = (id = 'inner') => '<div role="combobox" id="' + id + '" tabindex="0" aria-expanded="false">Lyon</div>';
  customElements.define('x-shadow', class extends HTMLElement {
    connectedCallback() {
      const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
      root.innerHTML = box();
      if (this.hasAttribute('ref') && 'referenceTarget' in root) root.referenceTarget = 'inner';
    }
  });
  customElements.define('x-light', class extends HTMLElement {
    connectedCallback() {
      this.innerHTML = box(this.getAttribute('inner-id') || 'inner-' + Math.random().toString(36).slice(2));
      // Ce que ferait un composant « scoped » : transmettre aria-labelledby de l'hôte au champ.
      const ids = this.getAttribute('aria-labelledby');
      if (ids) { this.firstElementChild.setAttribute('aria-labelledby', ids); this.removeAttribute('aria-labelledby'); }
    }
  });
</script>`;

const CASES = [
  "Shadow, aria-labelledby sur l'hôte",
  "Shadow + referenceTarget, aria-labelledby sur l'hôte",
  "Shadow + referenceTarget, label for sur l'hôte",
  'Light, aria-labelledby recopié sur le champ interne',
  'Light, label for sur le champ interne',
];

test('libellés externes : Shadow DOM contre DOM léger', async ({ page, browserName }) => {
  await page.setContent(PAGE);
  const found: Record<string, boolean> = {};
  for (const name of CASES)
    found[name] = (await page.getByRole('combobox', { name }).count()) === 1;
  // Nom calculé par Chromium lui-même (arbre d'accessibilité réel, via CDP), en plus du calcul Playwright.
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as {
    nodes: { role?: { value: string }; name?: { value: string } }[];
  };
  const chromium = nodes
    .filter((n) => n.role?.value === 'combobox')
    .map((n) => n.name?.value ?? '');
  const axe = await new AxeBuilder({ page }).withRules(['aria-input-field-name']).analyze();
  console.log(
    JSON.stringify(
      {
        navigateur: `${browserName} ${page.context().browser()?.version()}`,
        referenceTarget: await page.evaluate(() => 'referenceTarget' in ShadowRoot.prototype),
        nomAccessibleTrouve: found,
        nomsSelonChromium: chromium,
        axeChampsSansNom: axe.violations[0]?.nodes.length ?? 0,
      },
      null,
      2,
    ),
  );

  // Constats qui fondent la recommandation du bilan.
  expect(found[CASES[0]], 'un aria-labelledby externe ne traverse pas le Shadow DOM').toBe(false);
  expect(found[CASES[3]], 'dans le DOM léger, la référence d’id fonctionne').toBe(true);
  expect(found[CASES[4]], 'label for ne vise que des éléments natifs (input, select…)').toBe(false);
});
