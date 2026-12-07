/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, Output, NgZone } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@onec/components/components';

import { defineCustomElement as defineOnecButton } from '@onec/components/components/onec-button.js';
import { defineCustomElement as defineOnecIcon } from '@onec/components/components/onec-icon.js';
import { defineCustomElement as defineOnecSelect } from '@onec/components/components/onec-select.js';
@ProxyCmp({
  defineCustomElementFn: defineOnecButton,
  inputs: ['color', 'disabled', 'loading', 'name', 'size', 'type', 'value', 'variant']
})
@Component({
  selector: 'onec-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['color', 'disabled', 'loading', 'name', 'size', 'type', 'value', 'variant'],
})
export class OnecButton {
  protected el: HTMLOnecButtonElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface OnecButton extends Components.OnecButton {}


@ProxyCmp({
  defineCustomElementFn: defineOnecIcon,
  inputs: ['label', 'name', 'size']
})
@Component({
  selector: 'onec-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['label', { name: 'name', required: true }, 'size'],
})
export class OnecIcon {
  protected el: HTMLOnecIconElement;
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


export declare interface OnecIcon extends Components.OnecIcon {}


@ProxyCmp({
  defineCustomElementFn: defineOnecSelect,
  inputs: ['disabled', 'errorText', 'helperText', 'invalid', 'label', 'name', 'options', 'placeholder', 'required', 'size', 'validation', 'value'],
  methods: ['setFocus', 'checkValidity', 'reportValidity']
})
@Component({
  selector: 'onec-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['disabled', 'errorText', 'helperText', 'invalid', 'label', 'name', 'options', 'placeholder', 'required', 'size', 'validation', 'value'],
  outputs: ['onecChange', 'onecBlur'],
})
export class OnecSelect {
  protected el: HTMLOnecSelectElement;
  @Output() onecChange = new EventEmitter<OnecSelectCustomEvent<IOnecSelectSelectChangeDetail>>();
  @Output() onecBlur = new EventEmitter<OnecSelectCustomEvent<void>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { OnecSelectCustomEvent } from '@onec/components/components';
import type { SelectChangeDetail as IOnecSelectSelectChangeDetail } from '@onec/components/components';

export declare interface OnecSelect extends Components.OnecSelect {
  /**
   * L'utilisateur a choisi une valeur. Jamais émis quand `value` change par le code.
Annulable : `preventDefault()` rétablit la valeur précédente (usage contrôlé en React).
   */
  onecChange: EventEmitter<OnecSelectCustomEvent<IOnecSelectSelectChangeDetail>>;
  /**
   * Le champ a perdu le focus.
   */
  onecBlur: EventEmitter<OnecSelectCustomEvent<void>>;
}


