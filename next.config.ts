import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
      // 1.3.0 커리어 카드: ESPN 공식 로고를 같은 서버 주소(/_next/image)로 받아 캡처가 막히지 않게 합니다.
      {
        protocol: 'https',
        hostname: 'a.espncdn.com',
        port: '',
        pathname: '/i/teamlogos/**',
      },
    ],
  },
  output: 'standalone',
  // 1.1.4 오프라인 캐시: 서비스 워커 파일은 항상 새로 확인하게 해서 업데이트가 바로 퍼지게 합니다.
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
  // 서비스 소개·이용 가이드·공략 페이지는 홈페이지(home.roadtomvp.com)에 있습니다. 이 주소로 들어와도 그곳으로 보냅니다.
  async redirects() {
    return [
      { source: '/about', destination: 'https://home.roadtomvp.com/about', permanent: true },
      { source: '/guide', destination: 'https://home.roadtomvp.com/guide', permanent: true },
      { source: '/mvp-guide', destination: 'https://home.roadtomvp.com/mvp-guide', permanent: true },
      { source: '/manager-guide', destination: 'https://home.roadtomvp.com/manager-guide', permanent: true },
    ];
  },
  transpilePackages: ['motion'],
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
