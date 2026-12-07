import { expect, test, type Page } from '@playwright/test';

// Comportement du Select : clavier (APG Select-Only Combobox), formulaire natif, superpositions.
// Contrat : docs/contracts/select.md.

async function open(page: Page, story: string) {
  await page.goto(`/iframe.html?id=experimental-select--${story}&viewMode=story`);
  await page.locator('onec-select.hydrated').first().waitFor();
}

test.describe('clavier', () => {
  test('ouvre, navigue, saute les options désactivées, choisit', async ({ page }) => {
    await open(page, 'default');
    const box = page.getByRole('combobox', { name: 'Ville' });
    await page.keyboard.press('Tab');
    await expect(box).toBeFocused();
    await expect(box).toHaveAttribute('aria-expanded', 'false');

    await page.keyboard.press('ArrowDown');
    await expect(box).toHaveAttribute('aria-expanded', 'true');
    await expect(box).toHaveAttribute('aria-activedescendant', 'option-0');

    await page.keyboard.press('End');
    await expect(box).toHaveAttribute('aria-activedescendant', 'option-9');
    await page.keyboard.press('Home');
    await page.keyboard.press('PageDown');
    await expect(box).toHaveAttribute('aria-activedescendant', 'option-9');

    // Nantes (4) → Nice (5, désactivée) est sautée → Paris (6)
    await page.keyboard.press('Home');
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
    await expect(box).toHaveAttribute('aria-activedescendant', 'option-4');
    await page.keyboard.press('ArrowDown');
    await expect(box).toHaveAttribute('aria-activedescendant', 'option-6');

    await page.keyboard.press('Enter');
    await expect(box).toHaveAttribute('aria-expanded', 'false');
    await expect(box).toHaveText('Paris');
    await expect(page.locator('onec-select')).toHaveJSProperty('value', 'paris');
  });

  test('recherche par saisie, Échap annule, Tab choisit', async ({ page }) => {
    await open(page, 'default');
    const box = page.getByRole('combobox', { name: 'Ville' });
    await box.focus();
    await page.keyboard.type('mo');
    await expect(box).toHaveAttribute('aria-expanded', 'true');
    await expect(box).toHaveAttribute('aria-activedescendant', 'option-3'); // Montpellier
    await page.keyboard.press('Escape');
    await expect(box).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('onec-select')).toHaveJSProperty('value', '');

    await page.waitForTimeout(600);
    await page.keyboard.press('t');
    await expect(box).toHaveAttribute('aria-activedescendant', 'option-9'); // Toulouse
    await page.keyboard.press('Tab');
    await expect(page.locator('onec-select')).toHaveJSProperty('value', 'toulouse');
    await expect(box).not.toBeFocused();
  });

  test('onecChange émis une fois par choix utilisateur, jamais par le code', async ({ page }) => {
    await open(page, 'default');
    await page.evaluate(() => {
      (window as any).events = [];
      const el = document.querySelector('onec-select')!;
      el.addEventListener('onecChange', (e: any) => (window as any).events.push(e.detail.value));
      (el as any).value = 'lyon';
    });
    const box = page.getByRole('combobox', { name: 'Ville' });
    await box.click();
    await page.getByRole('option', { name: 'Rennes' }).click();
    await expect(box).toHaveText('Rennes');
    await expect(box).toBeFocused();
    expect(await page.evaluate(() => (window as any).events)).toEqual(['rennes']);
  });
});

test.describe('formulaire natif', () => {
  test('required bloque la soumission, FormData, reset, fieldset disabled', async ({ page }) => {
    await open(page, 'native-form');
    const city = page.getByRole('combobox', { name: 'Ville' });
    const output = page.locator('#output');

    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(output).toHaveText('');
    await expect(city).toHaveAttribute('aria-invalid', 'true');
    await expect(city).toHaveAccessibleDescription(/Choisissez une option/);
    await expect(city).toBeFocused();

    await city.click();
    await page.getByRole('option', { name: 'Lille' }).click();
    await expect(city).not.toHaveAttribute('aria-invalid');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(output).toHaveText('{"city":"lille","size":"m"}');

    await page.getByRole('combobox', { name: 'Taille' }).click();
    await page.getByRole('option', { name: 'Grande' }).click();
    await page.getByRole('button', { name: 'Réinitialiser' }).click();
    await expect(city).toHaveText('Choisir une ville');
    await expect(page.getByRole('combobox', { name: 'Taille' })).toHaveText('Moyenne');
    await expect(city).not.toHaveAttribute('aria-invalid');

    await page.evaluate(
      () => ((document.getElementById('fs') as HTMLFieldSetElement).disabled = true),
    );
    await expect(city).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(output).toHaveText('{}');
  });
});

test.describe('libellé externe (Shadow DOM)', () => {
  test('label for et aria-labelledby sont recopiés dans le champ', async ({ page }) => {
    await open(page, 'external-label');
    await expect(page.getByRole('combobox', { name: 'Pays (label for)' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Région (aria-labelledby)' })).toBeVisible();
    await page.locator('label[for="ext-for"]').click();
    await expect(page.getByRole('combobox', { name: 'Pays (label for)' })).toBeFocused();
  });
});

test.describe('superpositions', () => {
  /** L'élément visible au centre de chaque option est bien le Select (pas un voisin qui le recouvre). */
  async function expectListOnTop(page: Page, id: string) {
    const host = page.locator(`#${id}`);
    await host.getByRole('combobox').focus();
    await page.keyboard.press('ArrowDown');
    const options = host.getByRole('option');
    await expect(options.first()).toBeVisible();
    for (const i of [0, 3]) {
      const b = (await options.nth(i).boundingBox())!;
      const hit = await page.evaluate(
        ([x, y]) => (document.elementFromPoint(x, y) as HTMLElement | null)?.id,
        [b.x + b.width / 2, b.y + b.height / 2],
      );
      expect(hit, `option ${i} de #${id} recouverte`).toBe(id);
    }
    return host;
  }

  test('overflow hidden, z-index 9999, ancêtre transformé', async ({ page }) => {
    await open(page, 'overlays');
    for (const id of ['clipped', 'under', 'transformed']) {
      await expectListOnTop(page, id);
      await page.keyboard.press('Escape');
    }
  });

  test('près du bord bas : la liste passe au-dessus du champ et reste à l’écran', async ({
    page,
  }) => {
    await open(page, 'overlays');
    const host = await expectListOnTop(page, 'bottom');
    const trigger = (await host.getByRole('combobox').boundingBox())!;
    const list = (await host.getByRole('listbox').boundingBox())!;
    expect(list.y + list.height).toBeLessThanOrEqual(trigger.y);
    expect(list.y).toBeGreaterThanOrEqual(0);
  });

  test('clic extérieur ferme la liste', async ({ page }) => {
    await open(page, 'default');
    const box = page.getByRole('combobox', { name: 'Ville' });
    await box.click();
    await expect(box).toHaveAttribute('aria-expanded', 'true');
    await page.mouse.click(600, 500);
    await expect(box).toHaveAttribute('aria-expanded', 'false');
  });
});
