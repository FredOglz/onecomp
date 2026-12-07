import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { figmaDesign } from '../../../.storybook/figma';

// Stories du Select (expérimental). Elles servent aussi de pages de test aux specs Playwright
// (e2e/select.*.spec.ts) : formulaire natif, liste dans un conteneur coupé, près du bord, 4 thèmes.

const cities = [
  { value: 'lyon', label: 'Lyon' },
  { value: 'lille', label: 'Lille' },
  { value: 'marseille', label: 'Marseille' },
  { value: 'montpellier', label: 'Montpellier' },
  { value: 'nantes', label: 'Nantes' },
  { value: 'nice', label: 'Nice', disabled: true },
  { value: 'paris', label: 'Paris' },
  { value: 'rennes', label: 'Rennes' },
  { value: 'strasbourg', label: 'Strasbourg' },
  { value: 'toulouse', label: 'Toulouse' },
];

const themes = [
  ['b2c', 'light'],
  ['b2c', 'dark'],
  ['b2b', 'light'],
  ['b2b', 'dark'],
] as const;

type Args = {
  label: string;
  placeholder: string;
  helperText: string;
  errorText: string;
  size: 'small' | 'medium' | 'large';
  required: boolean;
  disabled: boolean;
  invalid: boolean;
  value: string;
};

const select = (a: Partial<Args>, id = 'city') => html`
  <onec-select
    id=${id}
    name=${id}
    label=${ifDefined(a.label)}
    placeholder=${ifDefined(a.placeholder)}
    helper-text=${ifDefined(a.helperText)}
    error-text=${ifDefined(a.errorText)}
    size=${ifDefined(a.size)}
    value=${ifDefined(a.value)}
    ?required=${a.required}
    ?disabled=${a.disabled}
    ?invalid=${a.invalid}
    .options=${cities}
  ></onec-select>
`;

const meta: Meta<Args> = {
  title: 'Expérimental/Select',
  id: 'experimental-select',
  render: (args) => html`<div class="onec-stage">${select(args)}</div>`,
  parameters: { design: figmaDesign('selectComponentSet') },
  args: {
    label: 'Ville',
    placeholder: 'Choisir une ville',
    helperText: 'Ville de livraison',
    errorText: '',
    size: 'medium',
    required: false,
    disabled: false,
    invalid: false,
    value: '',
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
  },
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

export const Invalid: Story = {
  args: { invalid: true, errorText: 'Cette ville n’est pas desservie.' },
};

/** Les états dans les 4 thèmes, liste ouverte en bas (tests visuels et axe). */
export const AllThemes: Story = {
  parameters: { themes: 'all', design: figmaDesign('selectThemes') },
  render: () => html`
    ${themes.map(
      ([brand, theme]) => html`
        <section class="onec-theme" data-brand=${brand} data-theme=${theme}>
          <div style="display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start">
            ${select({ label: 'Vide', placeholder: 'Choisir' }, `${brand}-${theme}-empty`)}
            ${select({ label: 'Rempli', value: 'paris', helperText: 'Aide' }, `${brand}-${theme}-filled`)}
            ${select(
              { label: 'Invalide', invalid: true, errorText: 'Erreur à corriger' },
              `${brand}-${theme}-invalid`,
            )}
            ${select({ label: 'Désactivé', disabled: true, value: 'lyon' }, `${brand}-${theme}-disabled`)}
          </div>
        </section>
      `,
    )}
  `,
};

/** Formulaire natif : FormData, required, reset, fieldset disabled. */
export const NativeForm: Story = {
  render: () => html`
    <form
      class="onec-stage"
      style="display:grid;gap:16px;max-width:360px"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        const data = new FormData(e.target as HTMLFormElement);
        (document.getElementById('output') as HTMLElement).textContent = JSON.stringify(
          Object.fromEntries(data),
        );
      }}
    >
      <fieldset id="fs" style="border:0;padding:0;margin:0;display:grid;gap:16px">
        <onec-select name="city" label="Ville" placeholder="Choisir une ville" required>
          ${cities.map(
            (c) => html`<option value=${c.value} ?disabled=${!!c.disabled}>${c.label}</option>`,
          )}
        </onec-select>
        <onec-select name="size" label="Taille" value="m">
          <option value="s">Petite</option>
          <option value="m">Moyenne</option>
          <option value="l">Grande</option>
        </onec-select>
      </fieldset>
      <div style="display:flex;gap:8px">
        <onec-button type="submit">Envoyer</onec-button>
        <onec-button type="reset" variant="outlined">Réinitialiser</onec-button>
      </div>
      <output id="output"></output>
    </form>
  `,
};

/** Libellés externes : <label for> et aria-labelledby visent l'hôte, pas le champ interne. */
export const ExternalLabel: Story = {
  render: () => html`
    <div class="onec-stage" style="display:grid;gap:16px;max-width:360px">
      <label for="ext-for">Pays (label for)</label>
      <onec-select id="ext-for" .options=${cities}></onec-select>
      <span id="ext-by">Région (aria-labelledby)</span>
      <onec-select aria-labelledby="ext-by" .options=${cities}></onec-select>
    </div>
  `,
};

/**
 * Cas de superposition : conteneur en overflow hidden, champ près du bas de l'écran,
 * élément en z-index élevé, ancêtre transformé (comme une modale animée).
 */
export const Overlays: Story = {
  render: () => html`
    <div class="onec-stage" style="display:grid;gap:24px;max-width:420px">
      <div
        id="clip"
        style="overflow:hidden;height:96px;border:1px dashed currentColor;padding:8px;position:relative"
      >
        ${select({ label: 'Dans overflow: hidden' }, 'clipped')}
      </div>
      <div style="position:relative">
        ${select({ label: 'Sous un élément z-index 9999' }, 'under')}
        <div
          id="cover"
          style="position:absolute;left:0;right:0;top:80px;height:120px;z-index:9999;background:repeating-linear-gradient(45deg,#c00 0 8px,#fff 8px 16px)"
        ></div>
      </div>
      <div id="transformed" style="transform:translateZ(0);overflow:hidden;height:96px">
        ${select({ label: 'Ancêtre transformé' }, 'transformed')}
      </div>
    </div>
    <div style="position:fixed;left:16px;bottom:8px">
      ${select({ label: 'Près du bord bas' }, 'bottom')}
    </div>
  `,
};
