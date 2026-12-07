import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Le Shadow DOM est parcouru par axe-core. Les champs désactivés sont exclus du contraste (WCAG 1.4.3).
test('axe : Select dans les 4 thèmes, sans violation', async ({ page }) => {
  await page.goto('/iframe.html?id=experimental-select--all-themes&viewMode=story');
  await page.locator('onec-select.hydrated').first().waitFor();
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.nodes.length}`)).toEqual([]);
});

for (const [brand, theme] of [
  ['b2c', 'light'],
  ['b2c', 'dark'],
  ['b2b', 'light'],
  ['b2b', 'dark'],
]) {
  test(`axe : liste ouverte, ${brand} ${theme}`, async ({ page }) => {
    await page.goto(
      `/iframe.html?id=experimental-select--default&viewMode=story&globals=brand:${brand};theme:${theme}&args=value:paris`,
    );
    await page.locator('onec-select.hydrated').waitFor();
    await page.getByRole('combobox').click();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(results.violations.map((v) => `${v.id} : ${v.nodes.length}`)).toEqual([]);
  });
}

test('lecteur d’écran : nom, valeur, état et erreur exposés dans l’arbre d’accessibilité', async ({
  page,
}) => {
  await page.goto('/iframe.html?id=experimental-select--invalid&viewMode=story&args=value:lyon');
  await page.locator('onec-select.hydrated').waitFor();
  const box = page.getByRole('combobox', { name: 'Ville' });
  await expect(box).toHaveAccessibleDescription(
    'Ville de livraison Cette ville n’est pas desservie.',
  );
  await expect(box).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('onec-select')).toMatchAriaSnapshot(`
    - text: Ville
    - combobox "Ville": Lyon
  `);
});
