// Point d'entrée de @onec/angular. Les composants sont générés par le build de @onec/components
// dans src/generated : ne pas les modifier à la main.
import { DIRECTIVES } from './generated/index';
import { SelectValueAccessor } from './generated/select-value-accessor';

export * from './generated/proxies';
// Le value accessor est généré mais pas exporté par l'output target : on l'expose ici.
export { SelectValueAccessor } from './generated/select-value-accessor';
export { ValueAccessor } from './generated/value-accessor';

/** Tous les composants et le value accessor du Select (formControlName, ngModel). */
export const ONEC_COMPONENTS = [...DIRECTIVES, SelectValueAccessor] as const;
