import type { MetadataRoute } from 'next';
import { NEW_SITE_ORIGIN } from '../src/lib/domainMove';

// 검색엔진용 공개 페이지 목록 (/sitemap.xml). 관리자·API·세이브 이사(/move)는 넣지 않습니다.
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/patch-notes', '/privacy', '/terms'].map((path) => ({
    url: `${NEW_SITE_ORIGIN}${path}`,
  }));
}
