// Vérifie le Select dans les démos React (contrôlé) et Angular (Reactive Forms).
// Prérequis : pnpm build, puis servir les démos :
//   node packages/components/scripts/serve.mjs apps/react-demo/dist 6020
//   node packages/components/scripts/serve.mjs apps/angular-demo/dist/browser 6021
// Lancer : node packages/components/scripts/check-demo-forms.cjs
const { chromium } = require('@playwright/test');
const out = [];
const log = (...a) => {
  const l = a.map(String).join(' ');
  out.push(l);
  console.log(l);
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const p0 = p;
  p.on('pageerror', (e) => log('pageerror', e.message));
  p.on('console', (m) => m.type() === 'error' && log('console.error', m.text()));
  // ---- React
  await p.goto('http://localhost:6020/');
  await p.locator('#react-city.hydrated').waitFor();
  const rbox = p.getByRole('combobox', { name: 'Ville (contrôlé)' });
  await rbox.click();
  await p.getByRole('option', { name: 'Lille' }).click();
  await p0.waitForTimeout(150);
  log(
    'R choix Lille ->',
    await p.locator('#react-city-state').textContent(),
    '| affiché',
    await rbox.textContent(),
  );
  await p.getByRole('button', { name: 'Forcer Nantes' }).click();
  await p0.waitForTimeout(150);
  log('R forcer ->', await rbox.textContent());
  await p.getByLabel('Verrouiller').check();
  await rbox.click();
  await p.getByRole('option', { name: 'Paris' }).click();
  await p0.waitForTimeout(150);
  log(
    'R verrouillé, choix Paris -> état',
    await p.locator('#react-city-state').textContent(),
    '| affiché',
    await rbox.textContent(),
  );
  await p.getByLabel('Verrouiller').uncheck();
  await p.getByRole('button', { name: 'Vider' }).click();
  await p0.waitForTimeout(150);
  log(
    'R vider -> affiché',
    await rbox.textContent(),
    'invalid',
    await rbox.getAttribute('aria-invalid'),
  );
  await rbox.focus();
  await p.keyboard.press('Tab');
  await p0.waitForTimeout(150);
  log(
    'R après blur -> invalid',
    await rbox.getAttribute('aria-invalid'),
    'desc',
    await rbox.evaluate((e) => e.getAttribute('aria-describedby')),
  );
  await p.getByRole('button', { name: 'Enregistrer' }).click();
  await p.waitForTimeout(1400);
  await p0.waitForTimeout(150);
  log('R form natif ->', await p.getByRole('status').textContent());
  // ---- Angular
  await p.goto('http://localhost:6021/');
  await p.locator('#ng-city.hydrated').waitFor();
  const abox = p.getByRole('combobox', { name: 'Ville de livraison' });
  await p0.waitForTimeout(150);
  log(
    'A initial ->',
    (await p.locator('#ng-state').textContent()).trim(),
    'invalid',
    await abox.getAttribute('aria-invalid'),
  );
  await p.getByRole('button', { name: 'Valider' }).click();
  await p0.waitForTimeout(150);
  log(
    'A valider vide ->',
    (await p.locator('#ng-state').textContent()).trim(),
    'invalid',
    await abox.getAttribute('aria-invalid'),
  );
  await abox.focus();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  await p0.waitForTimeout(150);
  log(
    'A clavier Lille ->',
    (await p.locator('#ng-state').textContent()).trim(),
    'invalid',
    await abox.getAttribute('aria-invalid'),
  );
  await p.getByRole('button', { name: 'Forcer Paris' }).click();
  await p0.waitForTimeout(150);
  log('A setValue ->', await abox.textContent());
  await p.getByRole('button', { name: 'Valider' }).click();
  await p0.waitForTimeout(150);
  log('A envoyé ->', await p.locator('#ng-sent').textContent());
  await p.getByRole('button', { name: 'Activer / désactiver' }).click();
  await p0.waitForTimeout(150);
  log(
    'A disable ->',
    (await p.locator('#ng-state').textContent()).trim(),
    'aria-disabled',
    await abox.getAttribute('aria-disabled'),
  );
  await p.getByRole('button', { name: 'Activer / désactiver' }).click();
  await p.getByRole('button', { name: 'Réinitialiser' }).click();
  await p0.waitForTimeout(150);
  log(
    'A reset ->',
    (await p.locator('#ng-state').textContent()).trim(),
    '| affiché',
    await abox.textContent(),
    'invalid',
    await abox.getAttribute('aria-invalid'),
  );
  await b.close();
  const expected = [
    'R choix Lille -> État React : lille | affiché Lille',
    'R forcer -> Nantes',
    'R verrouillé, choix Paris -> état État React : nantes | affiché Nantes',
    'A valider vide -> Valeur : (vide) · INVALID · touché invalid true',
    'A clavier Lille -> Valeur : lille · VALID · touché invalid null',
    'A envoyé -> {"city":"paris"}',
    'A disable -> Valeur : paris · DISABLED · touché aria-disabled true',
    'A reset -> Valeur : (vide) · INVALID · non touché | affiché Choisir une ville invalid null',
  ];
  const missing = expected.filter((e) => !out.includes(e));
  if (missing.length) {
    console.error('ÉCHEC :\n' + missing.join('\n'));
    process.exit(1);
  }
  console.log(`OK : ${expected.length} vérifications`);
})();
