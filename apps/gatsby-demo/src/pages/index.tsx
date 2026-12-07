import type { HeadFC } from 'gatsby';
import { OnecButton, OnecIcon, OnecSelect } from '@onec/react/ssr';

// Page marketing générée statiquement. Les options du Select sont des <option> enfants :
// une propriété JavaScript (options={[...]}) ne serait pas présente dans le HTML généré.
export default function Index() {
  return (
    <main className="page" data-brand="b2c" data-theme="light">
      <div className="hero">
        <h1>Recevez votre devis en deux minutes</h1>
        <p>Choisissez votre ville et un conseiller vous rappelle dans la journée.</p>
        <form className="form" action="/merci" method="get">
          <OnecSelect name="city" label="Ville" placeholder="Choisir une ville" required>
            <option value="lyon">Lyon</option>
            <option value="lille">Lille</option>
            <option value="nantes">Nantes</option>
            <option value="paris">Paris</option>
          </OnecSelect>
          <OnecButton type="submit" size="medium">
            Demander un devis
            <OnecIcon slot="icon-end" name="arrow-right" />
          </OnecButton>
        </form>
        <p>Sans engagement. Réponse sous 24 heures ouvrées.</p>
      </div>
    </main>
  );
}

export const Head: HeadFC = () => (
  <>
    <title>Devis en deux minutes · onec</title>
    <meta name="description" content="Démo de rendu serveur des Web Components onec." />
  </>
);
