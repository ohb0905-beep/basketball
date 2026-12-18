import type { MetadataRoute } from 'next';
import { NEW_SITE_ORIGIN } from '../src/lib/domainMove';

// 검색엔진용 공개 페이지 목록 (/sitemap.xml). 관리자·API·세이브 이사(/move)는 넣지 않습니다.
// 홈페이지의 서비스 소개·이용 가이드도 함께 알립니다 (bin 요청). lastmod는 빌드(배포) 시각입니다.
export default function sitemap(): MetadataRoute.Sitemap {
  const deployedAt = new Date();
  return [
    ...['', '/patch-notes', '/privacy', '/terms'].map((path) => ({ url: `${NEW_SITE_ORIGIN}${path}` })),
    ...['/about', '/guide', '/mvp-guide', '/manager-guide'].map((path) => ({
      url: `https://home.roadtomvp.com${path}`,
      lastModified: deployedAt,
    })),
  ];
}
