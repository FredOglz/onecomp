import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonApp,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { OnecButton, OnecSelect, SelectValueAccessor } from '@onec/angular';

@Component({
  selector: 'app-root',
  imports: [
    ReactiveFormsModule,
    IonApp,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonModal,
    OnecButton,
    OnecSelect,
    SelectValueAccessor,
  ],
  templateUrl: './app.html',
})
export class App {
  readonly cities = [
    { value: 'lyon', label: 'Lyon' },
    { value: 'lille', label: 'Lille' },
    { value: 'marseille', label: 'Marseille' },
    { value: 'nantes', label: 'Nantes' },
    { value: 'paris', label: 'Paris' },
    { value: 'rennes', label: 'Rennes' },
    { value: 'toulouse', label: 'Toulouse' },
  ];
  readonly slots = [
    { value: 'morning', label: 'Matin (8 h – 12 h)' },
    { value: 'afternoon', label: 'Après-midi (14 h – 18 h)' },
    { value: 'evening', label: 'Soir (18 h – 20 h)' },
  ];

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    city: ['', Validators.required],
    slot: ['', Validators.required],
  });
  readonly modalOpen = signal(false);
  readonly sent = signal('');
  readonly brand = signal<'b2c' | 'b2b'>('b2c');
  readonly scheme = signal<'light' | 'dark'>('light');

  send() {
    this.form.markAllAsTouched();
    if (this.form.valid) this.sent.set(JSON.stringify(this.form.getRawValue()));
  }

  toggleTheme() {
    this.scheme.update((s) => (s === 'light' ? 'dark' : 'light'));
    document.body.dataset['theme'] = this.scheme();
  }

  toggleBrand() {
    this.brand.update((b) => (b === 'b2c' ? 'b2b' : 'b2c'));
    document.body.dataset['brand'] = this.brand();
  }
}
