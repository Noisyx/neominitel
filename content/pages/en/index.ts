// English versions of the static pages of content/pages/ (i18n spec). Each page keeps the layout
// of its French original and has the id `<french id>@en`. A page missing here is shown in French.
import type { PageSource } from '../../../src/videotex';
import { DEFI_PAGES_EN } from './defi';
import { FANTOME_PAGES_EN } from './fantome';
import { GALERIE_PAGES_EN } from './galerie';
import { LIBRE_PAGES_EN } from './libre';
import { MATHS_PAGES_EN } from './maths';
import { SOMMAIRE_PAGES_EN } from './sommaire';

export const EN_PAGES: readonly PageSource[] = [
  ...SOMMAIRE_PAGES_EN,
  ...MATHS_PAGES_EN,
  ...FANTOME_PAGES_EN,
  ...LIBRE_PAGES_EN,
  ...GALERIE_PAGES_EN,
  ...DEFI_PAGES_EN,
];
