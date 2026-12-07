import {
  AttachInternals,
  Build,
  Component,
  Element,
  Event,
  EventEmitter,
  Host,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import type { ComponentInterface } from '@stencil/core';

const SIZES = ['small', 'medium', 'large'] as const;
const TYPEAHEAD_DELAY = 500;
const PAGE_STEP = 10;
const VIEWPORT_PADDING = 8;

export type SelectSize = (typeof SIZES)[number];

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectChangeDetail {
  value: string;
}

/**
 * Choisit une valeur dans une liste courte et fermée, dans un formulaire.
 * Pattern ARIA « Select-Only Combobox ». Contrat : `docs/contracts/select.md`.
 *
 * Les options viennent de la propriété `options` ou, à défaut, des enfants `<option>`.
 *
 * @part label - Le libellé.
 * @part trigger - Le champ (role combobox).
 * @part value - Le texte de la valeur ou du placeholder.
 * @part listbox - La liste des options (couche supérieure).
 * @part option - Une option.
 * @part option-selected - L'option choisie.
 * @part helper - Le texte d'aide.
 * @part error - Le message d'erreur.
 */
@Component({
  tag: 'onec-select',
  styleUrl: 'onec-select.scss',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class OnecSelect implements ComponentInterface {
  @Element() el!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /**
   * Libellé visible. Obligatoire. Un `<label for>` externe est recopié en secours,
   * mais ne suit pas ses modifications : préférer cette propriété.
   */
  @Prop() label?: string;

  /** Valeur choisie. Chaîne vide : aucune valeur. */
  @Prop({ mutable: true }) value = '';

  /** Options. À défaut, le composant lit ses enfants `<option>`. */
  @Prop() options?: SelectOption[];

  /** Texte affiché quand aucune valeur n'est choisie. */
  @Prop() placeholder?: string;

  /** Nom envoyé avec le formulaire. */
  @Prop({ reflect: true }) name?: string;

  /** Une valeur est obligatoire. */
  @Prop({ reflect: true }) required = false;

  /** Désactive le champ. */
  @Prop({ reflect: true }) disabled = false;

  /** Force l'état invalide (validation pilotée par l'application). */
  @Prop({ reflect: true }) invalid = false;

  /** Message d'erreur. Sans lui, le message natif du navigateur. */
  @Prop() errorText?: string;

  /** Texte d'aide sous le champ. */
  @Prop() helperText?: string;

  /**
   * Qui affiche l'erreur. `auto` : le composant, après soumission ou perte de focus.
   * `manual` : seulement `invalid`, posé par l'application (Reactive Forms, React Hook Form…),
   * qui possède alors l'état « touché ».
   */
  @Prop() validation: 'auto' | 'manual' = 'auto';

  /** Hauteur : 32, 40 ou 48 px. */
  @Prop({ reflect: true, mutable: true }) size: SelectSize = 'medium';

  /**
   * L'utilisateur a choisi une valeur. Jamais émis quand `value` change par le code.
   * Annulable : `preventDefault()` rétablit la valeur précédente (usage contrôlé en React).
   */
  @Event({ bubbles: true, composed: true, cancelable: true })
  onecChange!: EventEmitter<SelectChangeDetail>;

  /** Le champ a perdu le focus. */
  @Event({ bubbles: true, composed: true }) onecBlur!: EventEmitter<void>;

  @State() open = false;
  @State() activeIndex = -1;
  @State() childOptions: SelectOption[] = [];
  @State() externalLabel = '';
  @State() touched = false;
  @State() submitted = false;
  @State() formDisabled = false;
  @State() validationMessage = '';

  private trigger?: HTMLElement;
  private listbox?: HTMLElement;
  private defaultValue = '';
  private typeahead = '';
  private typeaheadTimer?: ReturnType<typeof setTimeout>;
  private stopAutoUpdate?: () => void;
  private observer?: MutationObserver;

  private get items(): SelectOption[] {
    return this.options ?? this.childOptions;
  }

  private get selectedIndex() {
    return this.items.findIndex((o) => o.value === this.value);
  }

  private get inactive() {
    return this.disabled || this.formDisabled;
  }

  private get showError() {
    if (this.invalid) return true;
    if (this.validation === 'manual') return false;
    return (this.touched || this.submitted) && !!this.validationMessage;
  }

  // ---- Cycle de vie -------------------------------------------------------

  componentWillLoad() {
    if (!SIZES.includes(this.size)) this.size = 'medium';
    this.readChildOptions();
    this.defaultValue = this.value;
  }

  componentDidLoad() {
    // Rendu serveur (hydrate) : ni MutationObserver ni ElementInternals.
    if (Build.isServer) return;
    this.observer = new MutationObserver(() => this.readChildOptions());
    this.observer.observe(this.el, { childList: true, subtree: true, characterData: true });
    this.readExternalLabel();
    this.syncForm();
    if (!this.label && !this.externalLabel) {
      console.warn('[onec-select] libellé manquant : renseigner `label`.', this.el);
    }
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    this.close();
  }

  @Watch('value')
  @Watch('required')
  @Watch('invalid')
  @Watch('errorText')
  onStateChange() {
    this.syncForm();
  }

  // ---- Formulaire (ElementInternals) -------------------------------------

  private syncForm() {
    if (!this.internals) return;
    this.internals.setFormValue(this.value || null);
    const anchor = this.trigger;
    if (this.required && !this.value) {
      this.internals.setValidity(
        { valueMissing: true },
        this.errorText || 'Choisissez une option dans la liste.',
        anchor,
      );
    } else if (this.invalid) {
      this.internals.setValidity(
        { customError: true },
        this.errorText || 'Valeur invalide.',
        anchor,
      );
    } else {
      this.internals.setValidity({});
    }
    this.validationMessage = this.internals.validationMessage;
  }

  formResetCallback() {
    this.value = this.defaultValue;
    this.touched = false;
    this.submitted = false;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
    if (disabled) this.close();
  }

  formStateRestoreCallback(state: string | null) {
    this.value = state ?? '';
  }

  /** Le formulaire a tenté une soumission et ce champ est invalide. */
  @Listen('invalid')
  onInvalid() {
    this.submitted = true;
  }

  /** Clic sur un `<label for>` externe : le navigateur clique l'hôte, on donne le focus. */
  @Listen('click')
  onHostClick(event: MouseEvent) {
    if (event.composedPath()[0] === this.el) this.trigger?.focus();
  }

  @Method()
  async setFocus() {
    this.trigger?.focus();
  }

  @Method()
  async checkValidity() {
    return this.internals.checkValidity();
  }

  @Method()
  async reportValidity() {
    this.submitted = true;
    return this.internals.reportValidity();
  }

  // ---- Données ------------------------------------------------------------

  private readChildOptions() {
    // Attributs plutôt que propriétés : le DOM simulé du rendu serveur n'implémente pas option.value.
    const label = (o: Element) => (o.textContent ?? '').trim();
    const value = (o: Element) => o.getAttribute('value') ?? label(o);
    this.childOptions = Array.from(this.el.querySelectorAll('option')).map((o) => ({
      value: value(o),
      label: label(o),
      disabled: o.hasAttribute('disabled'),
    }));
    if (!this.value) {
      const selected = this.el.querySelector('option[selected]');
      if (selected) this.value = value(selected);
    }
  }

  /**
   * Un `<label for>` ou un `aria-labelledby` externes visent l'hôte : ils ne traversent pas
   * le Shadow DOM jusqu'au champ. On recopie leur texte dans le libellé interne.
   */
  private readExternalLabel() {
    const labels = Array.from(this.internals?.labels ?? []) as HTMLElement[];
    let text = labels.map((l) => l.textContent ?? '').join(' ');
    const ids = this.el.getAttribute('aria-labelledby');
    if (!text && ids) {
      const root = this.el.getRootNode() as Document | ShadowRoot;
      text = ids
        .split(/\s+/)
        .map((id) => root.getElementById?.(id)?.textContent ?? '')
        .join(' ');
    }
    this.externalLabel = text.replace(/\s+/g, ' ').trim();
  }

  // ---- Ouverture et positionnement ---------------------------------------

  private async openList(index = this.selectedIndex) {
    if (this.inactive || this.open || !this.listbox) return;
    this.open = true;
    this.activeIndex = this.clampToEnabled(index < 0 ? 0 : index, 1);
    this.listbox.showPopover();
    const { autoUpdate } = await import('@floating-ui/dom');
    this.stopAutoUpdate = autoUpdate(this.trigger!, this.listbox, () => this.position());
    document.addEventListener('pointerdown', this.onDocumentPointerDown, true);
  }

  private close() {
    if (!this.open) return;
    this.open = false;
    this.stopAutoUpdate?.();
    this.stopAutoUpdate = undefined;
    document.removeEventListener('pointerdown', this.onDocumentPointerDown, true);
    if (this.listbox?.matches(':popover-open')) this.listbox.hidePopover();
  }

  private async position() {
    if (!this.trigger || !this.listbox) return;
    const { computePosition, offset, flip, shift, size, hide } = await import('@floating-ui/dom');
    const style = getComputedStyle(this.listbox);
    const gap = parseFloat(style.getPropertyValue('--_list-offset')) || 4;
    const maxHeight = parseFloat(style.getPropertyValue('--_list-max-height')) || 320;
    const { x, y, middlewareData } = await computePosition(this.trigger, this.listbox, {
      strategy: 'fixed',
      placement: 'bottom-start',
      middleware: [
        offset(gap),
        flip({ padding: VIEWPORT_PADDING }),
        shift({ padding: VIEWPORT_PADDING }),
        size({
          padding: VIEWPORT_PADDING,
          apply({ availableHeight, rects, elements }) {
            Object.assign(elements.floating.style, {
              minWidth: `${rects.reference.width}px`,
              maxHeight: `${Math.max(Math.min(availableHeight, maxHeight), 80)}px`,
            });
          },
        }),
        hide(),
      ],
    });
    Object.assign(this.listbox.style, { left: `${x}px`, top: `${y}px` });
    // Le champ est sorti de l'écran (défilement) : on ferme plutôt que de laisser la liste flotter.
    if (middlewareData.hide?.referenceHidden) this.close();
  }

  private onDocumentPointerDown = (event: PointerEvent) => {
    if (!event.composedPath().includes(this.el)) this.close();
  };

  // ---- Sélection ----------------------------------------------------------

  private select(index: number) {
    const option = this.items[index];
    if (!option || option.disabled) return;
    const previous = this.value;
    if (option.value === previous) return;
    // La valeur change avant l'événement : le value accessor Angular lit event.target.value.
    this.value = option.value;
    const event = this.onecChange.emit({ value: option.value });
    if (event.defaultPrevented) this.value = previous;
  }

  /** Index activable le plus proche dans la direction donnée, sans boucler. */
  private clampToEnabled(index: number, direction: 1 | -1): number {
    const items = this.items;
    if (!items.length) return -1;
    let i = Math.max(0, Math.min(items.length - 1, index));
    while (items[i]?.disabled) {
      i += direction;
      if (i < 0 || i >= items.length) return this.clampToEnabled(index, direction === 1 ? -1 : 1);
    }
    return i;
  }

  private move(index: number, direction: 1 | -1) {
    this.activeIndex = this.clampToEnabled(index, direction);
    this.listbox
      ?.querySelector(`#option-${this.activeIndex}`)
      ?.scrollIntoView?.({ block: 'nearest' });
  }

  private findByTypeahead(char: string): number {
    clearTimeout(this.typeaheadTimer);
    this.typeaheadTimer = setTimeout(() => (this.typeahead = ''), TYPEAHEAD_DELAY);
    this.typeahead += char.toLowerCase();
    const items = this.items;
    const start = this.open ? this.activeIndex : this.selectedIndex;
    // Même lettre répétée : on passe à l'option suivante qui commence par cette lettre.
    const repeated = this.typeahead.split('').every((c) => c === this.typeahead[0]);
    const search = repeated ? this.typeahead[0] : this.typeahead;
    const order = [...items.keys()].map((k) => (k + start + (repeated ? 1 : 0)) % items.length);
    return (
      order.find((i) => !items[i].disabled && items[i].label.toLowerCase().startsWith(search)) ?? -1
    );
  }

  // ---- Interactions -------------------------------------------------------

  private onTriggerClick = () => {
    if (this.open) this.close();
    else this.openList();
  };

  private onKeyDown = (event: KeyboardEvent) => {
    if (this.inactive) return;
    const { key, altKey } = event;
    const last = this.items.length - 1;

    if (!this.open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) {
        event.preventDefault();
        this.openList();
      } else if (key === 'Home') {
        event.preventDefault();
        this.openList(this.clampToEnabled(0, 1));
      } else if (key === 'End') {
        event.preventDefault();
        this.openList(this.clampToEnabled(last, -1));
      } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && key !== ' ') {
        const i = this.findByTypeahead(key);
        if (i >= 0) this.openList(i);
      }
      return;
    }

    switch (key) {
      case 'ArrowDown':
        event.preventDefault();
        if (altKey) break;
        this.move(this.activeIndex + 1, 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (altKey) {
          this.select(this.activeIndex);
          this.close();
        } else this.move(this.activeIndex - 1, -1);
        break;
      case 'Home':
        event.preventDefault();
        this.move(0, 1);
        break;
      case 'End':
        event.preventDefault();
        this.move(last, -1);
        break;
      case 'PageDown':
        event.preventDefault();
        this.move(Math.min(last, this.activeIndex + PAGE_STEP), 1);
        break;
      case 'PageUp':
        event.preventDefault();
        this.move(Math.max(0, this.activeIndex - PAGE_STEP), -1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (key === ' ' && this.typeahead) {
          // Espace au milieu d'une recherche par saisie : fait partie du texte cherché.
          const i = this.findByTypeahead(' ');
          if (i >= 0) this.move(i, 1);
          break;
        }
        this.select(this.activeIndex);
        this.close();
        break;
      case 'Escape':
        event.preventDefault();
        // Échap ferme la liste, pas la fenêtre qui la contient (ion-modal, <dialog>…).
        event.stopPropagation();
        this.close();
        break;
      case 'Tab':
        this.select(this.activeIndex);
        this.close();
        break;
      default:
        if (key.length === 1 && !event.ctrlKey && !event.metaKey) {
          const i = this.findByTypeahead(key);
          if (i >= 0) this.move(i, 1);
        }
    }
  };

  private onBlur = (event: FocusEvent) => {
    if (this.listbox?.contains(event.relatedTarget as Node)) return;
    this.close();
    this.touched = true;
    this.onecBlur.emit();
  };

  private onOptionClick = (index: number) => {
    this.select(index);
    this.close();
    this.trigger?.focus();
  };

  // ---- Rendu --------------------------------------------------------------

  render() {
    const items = this.items;
    const selected = items[this.selectedIndex];
    const label = this.label || this.externalLabel;
    const showError = this.showError;
    const errorMessage = this.errorText || this.validationMessage;
    const describedBy = [this.helperText && 'helper', showError && 'error']
      .filter(Boolean)
      .join(' ');

    return (
      <Host class={{ 'is-open': this.open, 'is-invalid': showError }}>
        <label part="label" id="label" class="label" onClick={() => this.trigger?.focus()}>
          {label}
          {this.required && (
            <span class="required" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
        <div
          part="trigger"
          class="trigger"
          id="trigger"
          role="combobox"
          tabindex={this.inactive ? -1 : 0}
          aria-haspopup="listbox"
          aria-expanded={this.open ? 'true' : 'false'}
          aria-controls="listbox"
          aria-labelledby="label"
          aria-describedby={describedBy || null}
          aria-activedescendant={
            this.open && this.activeIndex >= 0 ? `option-${this.activeIndex}` : null
          }
          aria-invalid={showError ? 'true' : null}
          aria-required={this.required ? 'true' : null}
          aria-disabled={this.inactive ? 'true' : null}
          ref={(el) => (this.trigger = el)}
          onClick={this.onTriggerClick}
          onKeyDown={this.onKeyDown}
          onBlur={this.onBlur}
        >
          <span part="value" class={{ value: true, placeholder: !selected }}>
            {selected ? selected.label : this.placeholder || ' '}
          </span>
          <onec-icon class="chevron" name="chevron-down" aria-hidden="true"></onec-icon>
        </div>
        <div
          part="listbox"
          class="listbox"
          id="listbox"
          role="listbox"
          aria-labelledby="label"
          tabindex={-1}
          ref={(el) => {
            this.listbox = el;
            if (el && !el.hasAttribute('popover')) el.setAttribute('popover', 'manual');
          }}
          // Le focus reste sur le champ : un clic dans la liste ne doit pas le lui voler.
          onPointerDown={(e: PointerEvent) => e.preventDefault()}
        >
          {items.map((option, i) => {
            const isSelected = i === this.selectedIndex;
            return (
              <div
                part={isSelected ? 'option option-selected' : 'option'}
                class={{ option: true, active: i === this.activeIndex, selected: isSelected }}
                id={`option-${i}`}
                role="option"
                aria-selected={isSelected ? 'true' : 'false'}
                aria-disabled={option.disabled ? 'true' : null}
                onClick={() => this.onOptionClick(i)}
                onPointerMove={() => !option.disabled && (this.activeIndex = i)}
              >
                <span class="option-label">{option.label}</span>
                {isSelected && (
                  <onec-icon class="check" name="check" aria-hidden="true"></onec-icon>
                )}
              </div>
            );
          })}
        </div>
        {this.helperText && (
          <div part="helper" class="helper" id="helper">
            {this.helperText}
          </div>
        )}
        <div part="error" class="error" id="error" hidden={!showError}>
          {showError && (
            <onec-icon class="error-icon" name="circle-alert" aria-hidden="true"></onec-icon>
          )}
          {showError ? errorMessage : ''}
        </div>
        {/* Pas de <slot> : les <option> enfants servent de données et ne s'affichent pas. */}
      </Host>
    );
  }
}
