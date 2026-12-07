// Vérifie la démo Angular + Ionic (test 3). Prérequis : pnpm --filter @onec/ionic-demo build, puis
//   node packages/components/scripts/serve.mjs apps/ionic-demo/dist/browser 6040
const { chromium, devices } = require('@playwright/test');
const URL = process.env.URL || 'http://localhost:6040/';
const r = {};
const hit = (p, sel) =>
  p.evaluate(async (s) => {
    const host = document.querySelector(s);
    const opt = host.shadowRoot.querySelector('[role=option]:nth-child(2)');
    const b = opt.getBoundingClientRect();
    const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return el?.id || el?.tagName.toLowerCase();
  }, sel);

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 7'] });
  const p = await ctx.newPage();
  const errors = [];
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(URL);
  await p.locator('onec-select.hydrated').first().waitFor();
  await p.locator('ion-content.hydrated').waitFor();
  await p.waitForTimeout(500);

  // 1. Coexistence de deux runtimes Stencil
  r.coexistence = await p.evaluate(() => ({
    ionHydrates: document.querySelectorAll(
      '.hydrated[class*="ion-"], ion-content.hydrated, ion-button.hydrated',
    ).length,
    onecHydrates: document.querySelectorAll('onec-select.hydrated, onec-button.hydrated').length,
  }));

  // 2. Select dans ion-content : ouverture, choix, défilement
  const city = p.getByRole('combobox', { name: 'Ville (composant onec)' });
  await city.click();
  await p.waitForTimeout(200);
  r.listeAuDessus = await hit(p, '#city');
  const before = await p.evaluate(() => {
    const h = document.querySelector('#city');
    return [
      h.shadowRoot.querySelector('[role=combobox]').getBoundingClientRect().bottom,
      h.shadowRoot.querySelector('[role=listbox]').getBoundingClientRect().top,
    ];
  });
  await p.evaluate(async () =>
    (await document.querySelector('ion-content').getScrollElement()).scrollBy(0, 60),
  );
  await p.waitForTimeout(300);
  const after = await p.evaluate(() => {
    const h = document.querySelector('#city');
    const lb = h.shadowRoot.querySelector('[role=listbox]');
    return [
      h.shadowRoot.querySelector('[role=combobox]').getBoundingClientRect().bottom,
      lb.getBoundingClientRect().top,
      lb.matches(':popover-open'),
    ];
  });
  r.defilementIonContent = {
    ecartAvant: Math.round(before[1] - before[0]),
    ecartApres: Math.round(after[1] - after[0]),
    listeOuverte: after[2],
  };
  await p.evaluate(async () =>
    (await document.querySelector('ion-content').getScrollElement()).scrollTo(0, 0),
  );
  await p.waitForTimeout(200);
  if (!(await city.getAttribute('aria-expanded')).includes('true')) await city.click();
  await p.getByRole('option', { name: 'Nantes' }).click();

  // 3. Select dans ion-modal (feuille à paliers)
  await p.locator('#open-modal').click();
  await p.locator('ion-modal.show-modal #slot.hydrated').waitFor();
  await p.waitForTimeout(600);
  const slot = p.getByRole('combobox', { name: 'Créneau de rappel' });
  await slot.click();
  await p.waitForTimeout(200);
  r.modale = { listeAuDessusDeLaModale: await hit(p, '#slot') };
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  r.modale.echapFermeAussiLaModale = !(await p.locator('ion-modal.show-modal').count());
  if (r.modale.echapFermeAussiLaModale) {
    await p.locator('#open-modal').click();
    await p.locator('ion-modal.show-modal #slot.hydrated').waitFor();
    await p.waitForTimeout(600);
  }
  await slot.click();
  await p.getByRole('option', { name: 'Soir (18 h – 20 h)' }).click();
  await p.locator('#close-modal').click();
  await p.waitForTimeout(500);
  r.modale.valeurDansLeFormulaire = await p.locator('#slot-value').textContent();

  await p.locator('ion-input input').fill('Camille');
  await p.locator('#submit').click();
  await p.waitForTimeout(300);
  r.envoi = await p.locator('#sent').textContent();
  r.etatFormulaire = await p.evaluate(() => ({
    nom: document.querySelector('ion-input').value,
    ville: document.querySelector('#city').value,
    creneau: document.querySelector('#slot')?.value ?? '(modale fermée)',
  }));
  await p.mouse.move(5, 5);

  // 4. Thème : ion-button et onec-button lisent les mêmes tokens, dans les 4 thèmes
  r.themes = {};
  for (const [brand, theme] of [
    ['b2c', 'light'],
    ['b2c', 'dark'],
    ['b2b', 'light'],
    ['b2b', 'dark'],
  ]) {
    await p.evaluate(
      ([b, t]) => Object.assign(document.body.dataset, { brand: b, theme: t }),
      [brand, theme],
    );
    await p.waitForTimeout(500); // fin des transitions de couleur
    r.themes[`${brand}-${theme}`] = await p.evaluate(() => {
      const bg = (el) => getComputedStyle(el).backgroundColor;
      const ion = document
        .querySelector('ion-button[color=primary]')
        .shadowRoot.querySelector('.button-native');
      const onec = document.querySelector('#submit').shadowRoot.querySelector('button');
      return {
        ionButton: bg(ion),
        onecButton: bg(onec),
        fond: getComputedStyle(document.body).getPropertyValue('--ion-background-color').trim(),
        onecSurface: getComputedStyle(document.body)
          .getPropertyValue('--onec-color-surface-default')
          .trim(),
        ecartMax: (() => {
          const n = (c) => c.match(/\d+/g).slice(0, 3).map(Number);
          const [a, b] = [n(bg(ion)), n(bg(onec))];
          return Math.max(...a.map((v, i) => Math.abs(v - b[i])));
        })(),
      };
    });
    await p.screenshot({ path: `/tmp/ionic-${brand}-${theme}.png` });
  }
  r.erreurs = errors;
  console.log(JSON.stringify(r, null, 2));
  await b.close();
})();
