import { useState, type FormEvent } from 'react';
import { OnecButton, OnecSelect } from '@onec/react';

const MOTIFS = [
  { value: 'devis', label: 'Devis' },
  { value: 'facture', label: 'Facture' },
  { value: 'reclamation', label: 'Réclamation' },
  { value: 'autre', label: 'Autre', disabled: true },
];

const CRENEAUX = [
  { value: 'matin', label: 'Matin' },
  { value: 'apres-midi', label: 'Après-midi' },
  { value: 'soir', label: 'Soir' },
];

const DEFAULT_CRENEAU = 'matin';

interface Submitted {
  motif: string;
  creneau: string;
}

export function CallbackForm() {
  const [motif, setMotif] = useState('');
  const [creneau, setCreneau] = useState(DEFAULT_CRENEAU);
  const [motifTouched, setMotifTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitted, setSubmitted] = useState<Submitted | null>(null);

  // validation="manual" : l'application possède l'état « touché » et pilote `invalid`.
  const motifInvalid = motif === '' && (motifTouched || submitAttempted);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitAttempted(true);
    if (motif === '') {
      setSubmitted(null);
      return;
    }
    setSubmitted({ motif, creneau });
  };

  const handleReset = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMotif('');
    setCreneau(DEFAULT_CRENEAU);
    setMotifTouched(false);
    setSubmitAttempted(false);
    setSubmitted(null);
  };

  return (
    <div data-brand="b2c" data-theme="light">
      <h1>Demande de rappel</h1>
      {/* noValidate : sinon la validation native bloque la soumission et onSubmit n'est jamais appelé */}
      <form noValidate onSubmit={handleSubmit} onReset={handleReset}>
        <OnecSelect
          name="motif"
          label="Motif"
          placeholder="Choisir un motif"
          required
          options={MOTIFS}
          value={motif}
          onOnecChange={(e) => setMotif(e.detail.value)}
          onOnecBlur={() => setMotifTouched(true)}
          validation="manual"
          invalid={motifInvalid}
          errorText="Choisissez un motif."
        />

        <OnecSelect
          name="creneau"
          label="Créneau"
          options={CRENEAUX}
          value={creneau}
          onOnecChange={(e) => setCreneau(e.detail.value)}
        />

        <OnecButton type="submit" variant="contained" color="primary">
          Envoyer
        </OnecButton>
        <OnecButton type="reset" variant="outlined" color="neutral">
          Réinitialiser
        </OnecButton>
      </form>

      {submitted && (
        <section aria-live="polite">
          <h2>Valeurs envoyées</h2>
          <pre>{JSON.stringify(submitted, null, 2)}</pre>
        </section>
      )}
    </div>
  );
}
