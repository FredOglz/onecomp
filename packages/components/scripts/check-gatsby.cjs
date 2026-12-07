// Vérifie la démo Gatsby (test 2) : contenu dans le HTML, saut de mise en page, erreurs d'hydratation, poids.
// Prérequis : pnpm --filter @onec/gatsby-demo build, puis
//   node packages/components/scripts/serve.mjs apps/gatsby-demo/public 6030
const { chromium } = require('@playwright/test');
const URL = process.env.URL || 'http://localhost:6030/';
(async () => {
  const b = await chromium.launch();
  const report = {};

  // 1. Sans JavaScript : ce que voit un robot d'indexation qui n'exécute pas le JS.
  const raw = await (await fetch(URL)).text();
  report.htmlBrut = {
    octets: raw.length,
    contientLibelleVille: raw.includes('>Ville<') || /<!--t\.[^>]*-->Ville</.test(raw),
    contientOptions: ['Lyon', 'Lille', 'Nantes', 'Paris'].every((c) => raw.includes(c)),
    contientBouton: raw.includes('Demander un devis'),
    shadowDomDeclaratif: (raw.match(/shadowrootmode="open"/g) || []).length,
  };
  const noJs = await b.newContext({
    javaScriptEnabled: false,
    viewport: { width: 800, height: 600 },
  });
  const p1 = await noJs.newPage();
  await p1.goto(URL);
  const box = async (p) => ({
    select: await p.locator('onec-select').boundingBox(),
    button: await p.locator('onec-button').boundingBox(),
  });
  report.sansJs = {
    ...(await box(p1)),
    comboboxNomme: await p1.getByRole('combobox', { name: 'Ville' }).count(),
  };
  await p1.screenshot({ path: '/tmp/gatsby-nojs.png' });

  // 2. Avec JavaScript : erreurs, saut de mise en page (CLS), poids transféré.
  const ctx = await b.newContext({ viewport: { width: 800, height: 600 } });
  const p = await ctx.newPage();
  const errors = [];
  let bytes = 0;
  const byType = {};
  p.on(
    'console',
    (m) => ['error', 'warning'].includes(m.type()) && errors.push(`${m.type()}: ${m.text()}`),
  );
  p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  p.on('response', async (r) => {
    try {
      const len = (await r.body()).length;
      bytes += len;
      const t = r.url().endsWith('.js') ? 'js' : r.url().endsWith('.css') ? 'css' : 'autre';
      byType[t] = (byType[t] || 0) + len;
    } catch {}
  });
  await p.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => !e.hadRecentInput && (window.__cls += e.value)),
    ).observe({ type: 'layout-shift', buffered: true });
  });
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1000);
  report.avecJs = {
    ...(await box(p)),
    cls: await p.evaluate(() => window.__cls),
    erreurs: errors,
    octetsTransferesNonCompresses: bytes,
    parType: byType,
  };
  // Interaction après hydratation
  await p.getByRole('combobox', { name: 'Ville' }).click();
  await p.waitForTimeout(300);
  await p.getByRole('option', { name: 'Nantes' }).click();
  await p.waitForTimeout(300);
  report.interactionApresHydratation = await p
    .getByRole('combobox', { name: 'Ville' })
    .textContent();
  await p.screenshot({ path: '/tmp/gatsby-js.png' });
  console.log(JSON.stringify(report, null, 2));
  await b.close();
})();
