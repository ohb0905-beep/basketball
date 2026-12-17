import type { MetadataRoute } from 'next';
import { NEW_SITE_ORIGIN } from '../src/lib/domainMove';

// 검색엔진 안내 (/robots.txt). 관리자·API·세이브 이사(/move)는 수집하지 않게 합니다.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/move'] },
    sitemap: `${NEW_SITE_ORIGIN}/sitemap.xml`,
  };
}
