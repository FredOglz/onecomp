import { useState, type FormEvent } from 'react';
import { OnecButton, OnecIcon, OnecSelect } from '@onec/react';

const cities = [
  { value: 'lyon', label: 'Lyon' },
  { value: 'lille', label: 'Lille' },
  { value: 'nantes', label: 'Nantes' },
  { value: 'paris', label: 'Paris' },
];

type Brand = 'b2c' | 'b2b';
type Scheme = 'light' | 'dark';

const colors = ['primary', 'secondary', 'neutral', 'success', 'warning', 'error', 'info'] as const;
const variants = ['contained', 'outlined', 'ghost'] as const;

export function App() {
  const [brand, setBrand] = useState<Brand>('b2c');
  const [scheme, setScheme] = useState<Scheme>('light');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState('');
  // Select contrôlé : React est la seule source de la valeur.
  const [city, setCity] = useState('');
  const [locked, setLocked] = useState(false);
  const [touched, setTouched] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    setResult('');
    setTimeout(() => {
      setSaving(false);
      setResult(`Envoyé : ${[...data].map(([k, v]) => `${k}=${v}`).join(', ')}`);
    }, 1200);
  };

  return (
    <main className="page" data-brand={brand} data-theme={scheme}>
      <header className="toolbar">
        <h1>onec · React</h1>
        <OnecButton
          variant="outlined"
          color="neutral"
          size="small"
          onClick={() => setBrand(brand === 'b2c' ? 'b2b' : 'b2c')}
        >
          Marque : {brand.toUpperCase()}
        </OnecButton>
        <OnecButton
          variant="outlined"
          color="neutral"
          size="small"
          onClick={() => setScheme(scheme === 'light' ? 'dark' : 'light')}
        >
          Schéma : {scheme === 'light' ? 'clair' : 'sombre'}
        </OnecButton>
      </header>

      <section>
        <h2>Variantes et couleurs</h2>
        <div className="grid">
          {variants.map((variant) =>
            colors.map((color) => (
              <OnecButton key={`${variant}-${color}`} variant={variant} color={color}>
                {color}
              </OnecButton>
            )),
          )}
        </div>
      </section>

      <section>
        <h2>Select contrôlé</h2>
        <div className="form">
          <OnecSelect
            id="react-city"
            label="Ville (contrôlé)"
            placeholder="Choisir une ville"
            options={cities}
            value={city}
            required
            validation="manual"
            invalid={touched && !city}
            errorText="Choisissez une ville."
            onOnecChange={(e) => {
              // Le composant change sa valeur lui-même : pour refuser, on annule l'événement.
              if (locked) e.preventDefault();
              else setCity(e.detail.value);
            }}
            onOnecBlur={() => setTouched(true)}
          />
          <label>
            <input type="checkbox" checked={locked} onChange={(e) => setLocked(e.target.checked)} />{' '}
            Verrouiller (React refuse les changements)
          </label>
          <OnecButton variant="outlined" color="neutral" onClick={() => setCity('nantes')}>
            Forcer Nantes
          </OnecButton>
          <OnecButton variant="ghost" color="neutral" onClick={() => setCity('')}>
            Vider
          </OnecButton>
        </div>
        <p id="react-city-state">État React : {city || '(vide)'}</p>
      </section>

      <section>
        <h2>Formulaire</h2>
        <form className="form" onSubmit={onSubmit}>
          <label>
            Immatriculation <input name="plate" defaultValue="AB-123-CD" />
          </label>
          <OnecSelect name="city" label="Ville (non contrôlé)" options={cities} value="lyon" />
          <OnecButton type="submit" name="action" value="save" loading={saving}>
            <OnecIcon slot="icon-start" name="check" />
            Enregistrer
          </OnecButton>
          <OnecButton type="reset" variant="ghost" color="neutral">
            Annuler
          </OnecButton>
        </form>
        <p role="status">{result}</p>
      </section>
    </main>
  );
}
