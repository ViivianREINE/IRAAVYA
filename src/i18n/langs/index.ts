import type { Strings } from '../en';
import hi from './hi';
import bn from './bn';
import te from './te';
import mr from './mr';
import ta from './ta';
import ur from './ur';
import gu from './gu';
import kn from './kn';
import ml from './ml';
import or from './or';
import pa from './pa';
import as from './as';
import mai from './mai';
import ne from './ne';
import kok from './kok';

// Each language only needs the keys it translates; anything missing falls back to English.
export const TRANSLATIONS: Record<string, Partial<Strings>> = { hi, bn, te, mr, ta, ur, gu, kn, ml, or, pa, as, mai, ne, kok };
