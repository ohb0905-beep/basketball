import { localizedMetadata } from '../../src/i18n/metadata';
import { metadata } from '../../src/app/terms/page';

export { default } from '../../src/app/terms/page';
export const generateMetadata = localizedMetadata('/terms', metadata);
