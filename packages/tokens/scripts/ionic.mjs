// Thème Ionic généré depuis les tokens résolus (dist/json) : une règle par marque × schéma.
// Ionic attend des couleurs en hexadécimal ET en triplets RGB (--ion-color-primary-rgb), qu'une
// variable CSS onec ne peut pas fournir : on les calcule ici. Voir docs/bilan-option-web-components.md.
import { readFile, writeFile } from 'node:fs/promises';
import { parse } from 'culori';

const rgb = (hex) => {
  const c = parse(hex);
  return [c.r, c.g, c.b].map((v) => Math.round(v * 255)).join(', ');
};
const ROLES = {
  primary: 'primary',
  secondary: 'secondary',
  success: 'success',
  warning: 'warning',
  danger: 'error',
  medium: 'neutral',
};

let css = '/* Généré par @onec/tokens (scripts/ionic.mjs). Ne pas modifier à la main. */\n';
for (const brand of ['b2c', 'b2b']) {
  for (const scheme of ['light', 'dark']) {
    const t = JSON.parse(await readFile(`dist/json/${brand}-${scheme}.json`, 'utf8'));
    const sel = `[data-brand='${brand}'][data-theme='${scheme}']${brand === 'b2c' && scheme === 'light' ? ', :root' : ''}`;
    const lines = [];
    for (const [ion, role] of Object.entries(ROLES)) {
      const a = t.color.action[role];
      lines.push(
        `--ion-color-${ion}: ${a.fill};`,
        `--ion-color-${ion}-rgb: ${rgb(a.fill)};`,
        `--ion-color-${ion}-contrast: ${a['on-fill']};`,
        `--ion-color-${ion}-contrast-rgb: ${rgb(a['on-fill'])};`,
        `--ion-color-${ion}-shade: ${a['fill-active']};`,
        `--ion-color-${ion}-tint: ${a['fill-hover']};`,
      );
    }
    const bg = t.color.surface.default;
    const fg = t.color.text.default;
    lines.push(
      `--ion-background-color: ${bg};`,
      `--ion-background-color-rgb: ${rgb(bg)};`,
      `--ion-text-color: ${fg};`,
      `--ion-text-color-rgb: ${rgb(fg)};`,
      `--ion-item-background: ${t.color.surface.raised};`,
      `--ion-toolbar-background: ${t.color.surface.raised};`,
      `--ion-border-color: ${t.color.border.field};`,
      `--ion-font-family: ${[]
        .concat(t.font.family.base)
        .map((f) => (f.includes(' ') ? `'${f}'` : f))
        .join(', ')};`,
    );
    css += `\n${sel} {\n  ${lines.join('\n  ')}\n}\n`;
  }
}
await writeFile('dist/css/ionic.css', css);
console.log('Thème Ionic généré : dist/css/ionic.css');
