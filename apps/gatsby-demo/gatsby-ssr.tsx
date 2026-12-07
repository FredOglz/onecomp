// Rendu serveur des Web Components onec pendant `gatsby build`.
// Les wrappers de `@onec/react/ssr` sont des composants asynchrones : ils exécutent le module
// hydrate de Stencil et rendent le Shadow DOM déclaratif (<template shadowrootmode="open">).
// renderToString (synchrone) ne les attend pas : on rend la page avec prerenderToNodeStream.
import type { GatsbySSR } from 'gatsby';
import { prerenderToNodeStream } from 'react-dom/static';

export const replaceRenderer: GatsbySSR['replaceRenderer'] = async ({
  bodyComponent,
  replaceBodyHTMLString,
}) => {
  const { prelude } = await prerenderToNodeStream(bodyComponent as React.ReactElement);
  let html = '';
  for await (const chunk of prelude) html += chunk;
  replaceBodyHTMLString(html);
};

export const onRenderBody: GatsbySSR['onRenderBody'] = ({ setHtmlAttributes }) => {
  setHtmlAttributes({ lang: 'fr' });
};
