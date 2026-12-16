import 'i18next';

import type { resources } from './index';

// Makes `t` check that every key exists.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: (typeof resources)['es'];
  }
}
