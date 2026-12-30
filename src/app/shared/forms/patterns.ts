import { Validators } from '@angular/forms';

/** At least one character that is not a space. */
export const NOT_BLANK = Validators.pattern(/\S/);
export const PHONE = Validators.pattern(/^\s*\+?(?:[\s()-]*\d){7,15}\s*$/);
