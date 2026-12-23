import { localizedMetadata } from '../../src/i18n/metadata';
import { metadata } from '../../src/app/patch-notes/page';

export { default } from '../../src/app/patch-notes/page';
export const generateMetadata = localizedMetadata('/patch-notes', metadata);
