import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { OnecButton, OnecIcon, OnecSelect, SelectValueAccessor } from '@onec/angular';

@Component({
  selector: 'app-root',
  imports: [OnecButton, OnecIcon, OnecSelect, SelectValueAccessor, ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  readonly colors = [
    'primary',
    'secondary',
    'neutral',
    'success',
    'warning',
    'error',
    'info',
  ] as const;
  readonly variants = ['contained', 'outlined', 'ghost'] as const;

  readonly brand = signal<'b2c' | 'b2b'>('b2c');
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly saving = signal(false);
  readonly result = signal('');

  readonly cities = [
    { value: 'lyon', label: 'Lyon' },
    { value: 'lille', label: 'Lille' },
    { value: 'nantes', label: 'Nantes' },
    { value: 'paris', label: 'Paris' },
  ];
  // Reactive Forms : le Select est lié par formControlName grâce au value accessor généré.
  readonly delivery = inject(FormBuilder).nonNullable.group({
    city: ['', Validators.required],
  });
  readonly sent = signal('');

  get city() {
    return this.delivery.controls.city;
  }

  send() {
    this.delivery.markAllAsTouched();
    if (this.delivery.valid) this.sent.set(JSON.stringify(this.delivery.getRawValue()));
  }

  toggleDisabled() {
    if (this.city.disabled) this.city.enable();
    else this.city.disable();
  }

  toggleBrand() {
    this.brand.update((b) => (b === 'b2c' ? 'b2b' : 'b2c'));
  }

  toggleScheme() {
    this.scheme.update((s) => (s === 'light' ? 'dark' : 'light'));
  }

  onSubmit(event: SubmitEvent) {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    this.saving.set(true);
    this.result.set('');
    setTimeout(() => {
      this.saving.set(false);
      this.result.set(`Envoyé : ${[...data].map(([k, v]) => `${k}=${v}`).join(', ')}`);
    }, 1200);
  }
}
