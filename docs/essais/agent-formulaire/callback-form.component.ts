import { JsonPipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { OnecButton, OnecSelect, SelectValueAccessor } from '@onec/angular';

const DEFAULT_CRENEAU = 'matin';

@Component({
  selector: 'app-callback-form',
  standalone: true,
  imports: [JsonPipe, ReactiveFormsModule, OnecSelect, SelectValueAccessor, OnecButton],
  templateUrl: './callback-form.component.html',
})
export class CallbackFormComponent {
  readonly motifs = [
    { value: 'devis', label: 'Devis' },
    { value: 'facture', label: 'Facture' },
    { value: 'reclamation', label: 'Réclamation' },
    { value: 'autre', label: 'Autre', disabled: true },
  ];

  readonly creneaux = [
    { value: 'matin', label: 'Matin' },
    { value: 'apres-midi', label: 'Après-midi' },
    { value: 'soir', label: 'Soir' },
  ];

  readonly form = new FormGroup({
    motif: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    creneau: new FormControl<string>(DEFAULT_CRENEAU, { nonNullable: true }),
  });

  submitted: { motif: string; creneau: string } | null = null;

  get motif() {
    return this.form.controls.motif;
  }

  onSubmit(): void {
    // Un envoi invalide marque tout « touché » pour afficher l'erreur.
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.submitted = null;
      return;
    }
    this.submitted = this.form.getRawValue();
  }

  onReset(): void {
    // form.reset() d'Angular ne passe pas par le reset natif : on redonne les valeurs initiales.
    this.form.reset({ motif: '', creneau: DEFAULT_CRENEAU });
    this.submitted = null;
  }
}
