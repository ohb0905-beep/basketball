import { localizedMetadata } from '../src/i18n/metadata';
import BenchToMvpApp from '../src/app/page';

export default function Page() {
  return <BenchToMvpApp />;
}

export const generateMetadata = localizedMetadata('/');
