import manifest from '../../src/i18n/manifest';

export function GET(request: Request) {
  const locale = new URL(request.url).searchParams.get('lang') === 'en' ? 'en' : 'ko';
  return Response.json(manifest(locale), { headers: { 'Content-Type': 'application/manifest+json' } });
}
