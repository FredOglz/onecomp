import type { GatsbyNode } from 'gatsby';

// Les Web Components sont des classes natives (ES2017+) : Babel ne doit pas les transformer en
// fonctions ES5, sinon `customElements.define` échoue (« Failed to construct 'HTMLElement' »).
// Avec pnpm, les paquets du monorepo sont résolus hors de node_modules : Gatsby les traite
// comme du code du site et les passe à Babel. On les exclut des règles JavaScript.
const PRECOMPILED =
  /[\\/](packages[\\/](components|react)[\\/]dist|@stencil[\\/]react-output-target|@lit[\\/]react)[\\/]/;

export const onCreateWebpackConfig: GatsbyNode['onCreateWebpackConfig'] = ({
  stage,
  actions,
  getConfig,
  plugins,
}) => {
  const config = getConfig();
  for (const rule of config.module.rules) {
    if (rule.test && String(rule.test).includes('js')) {
      const exclude = rule.exclude;
      rule.exclude = (path: string) =>
        PRECOMPILED.test(path) ||
        (typeof exclude === 'function'
          ? exclude(path)
          : exclude instanceof RegExp
            ? exclude.test(path)
            : false);
    }
  }
  // Sans Babel, ces fichiers gardent la résolution souple des imports sans extension.
  config.module.rules.push({
    test: /\.m?js$/,
    include: PRECOMPILED,
    resolve: { fullySpecified: false },
  });
  // Le module hydrate de Stencil ne sert qu'au rendu serveur (il dépend de modules Node) :
  // les wrappers de `@onec/react/ssr` l'importent dynamiquement, on l'exclut du bundle navigateur.
  if (stage === 'build-javascript' || stage === 'develop') {
    config.plugins.push(plugins.ignore({ resourceRegExp: /^@onec\/components\/hydrate$/ }));
  }
  actions.replaceWebpackConfig(config);
};
