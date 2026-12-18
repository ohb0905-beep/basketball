'use client';

import React, { useSyncExternalStore } from 'react';
import { CONTACT_EMAIL, GAME_NAME, GAME_VERSION } from '../../config/appMeta';
import {
  hasUnseenPatchNotes,
  markPatchNotesSeen,
  subscribePatchNotesSeen,
} from '../../lib/patchNotesSeen';

export interface FooterProps {
  onRequestFeedbackModal?: () => void;
  wide?: boolean;
  bottomSpacing?: 'default' | 'tabbar' | 'dock';
}

const COPYRIGHT_YEAR = new Date().getFullYear();

export function Footer({
  onRequestFeedbackModal,
  wide = false,
  bottomSpacing = 'default',
}: FooterProps) {
  // 서버 렌더와 하이드레이션 중에는 배지를 숨기고, 이후 localStorage 값을 따릅니다.
  const showPatchBadge = useSyncExternalStore(
    subscribePatchNotesSeen,
    () => hasUnseenPatchNotes(),
    () => false
  );

  const bottomPaddingClass =
    bottomSpacing === 'dock'
      ? 'pb-[156px]'
      : bottomSpacing === 'tabbar'
      ? 'pb-[88px]'
      : 'pb-8';

  return (
    <footer
      data-testid="app-footer"
      className={`w-full border-t border-[var(--t-g200)] bg-[var(--t-bg)] mt-6 ${bottomPaddingClass}`}
    >
      <div
        className={`mx-auto px-4 pt-5 space-y-3 text-[12px] text-[var(--t-g500)] transition-[max-width] duration-200 ${
          wide ? 'max-w-[760px]' : 'max-w-[560px]'
        }`}
      >
        {/* 링크 그룹: 비슷한 것끼리 세로 나열 */}
        <div className="flex flex-wrap justify-center sm:justify-between gap-x-8 gap-y-4">
          <div className="flex flex-col items-center sm:items-start">
            <span className="inline-flex items-center gap-1.5 min-h-[32px]">
              <span
                data-testid="footer-game-version"
                className="text-[12px] font-medium text-[var(--t-g500)] tabular-nums"
              >
                v{GAME_VERSION}
              </span>
              <a
                href="/patch-notes"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-patch-notes-link"
                onClick={() => markPatchNotesSeen()}
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors gap-1"
              >
                패치노트
                {showPatchBadge && (
                  <span
                    data-testid="footer-patch-notes-badge"
                    className="rounded-full bg-[var(--t-accent-soft)] px-1.5 py-px text-[10px] font-bold leading-[14px] text-[var(--t-accent-ink)] no-underline"
                  >
                    NEW
                  </span>
                )}
              </a>
            </span>
          </div>

          <nav aria-label="바로가기" className="flex flex-col items-center sm:items-start">
            <span className="min-h-[32px] inline-flex items-center font-bold text-[var(--t-g500)]">바로가기</span>
              <a
                href="https://home.roadtomvp.com"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-home-link"
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                홈페이지
              </a>
              <a
                href="https://manager.roadtomvp.com/"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-manager-link"
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                감독모드(BETA)
              </a>
          </nav>

          <nav aria-label="공략과 가이드" className="flex flex-col items-center sm:items-start">
            <span className="min-h-[32px] inline-flex items-center font-bold text-[var(--t-g500)]">공략·가이드</span>
              <a
                href="https://home.roadtomvp.com/guide#mvp"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-guide-link"
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                이용 가이드
              </a>
              <a
                href="https://home.roadtomvp.com/mvp-guide"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-mvp-guide-link"
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                로드투MVP 공략
              </a>
              <a
                href="https://home.roadtomvp.com/manager-guide"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-manager-guide-link"
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                감독모드 공략
              </a>
          </nav>

          <nav aria-label="정책 및 문의" className="flex flex-col items-center sm:items-start">
            <span className="min-h-[32px] inline-flex items-center font-bold text-[var(--t-g500)]">정책·문의</span>
              <a
                href="https://home.roadtomvp.com/about"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-about-link"
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                서비스 소개
              </a>
              <a
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-privacy-link"
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                개인정보처리방침
              </a>
              <a
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-terms-link"
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                이용약관
              </a>
            {onRequestFeedbackModal && (
              <button
                type="button"
                data-testid="footer-feedback-btn"
                onClick={onRequestFeedbackModal}
                className="min-h-[32px] inline-flex items-center font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 whitespace-nowrap transition-colors cursor-pointer"
              >
                문의 / 피드백
              </button>
            )}
          </nav>
        </div>

        {/* 2행: 문의 메일 */}
        <p className="text-[11px] text-[var(--t-g500)] text-center sm:text-left">
          문의 메일{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            data-testid="footer-contact-email"
            className="font-medium text-[var(--t-g600)] hover:text-[var(--t-g900)] hover:underline underline-offset-4 break-all transition-colors"
          >
            {CONTACT_EMAIL}
          </a>
        </p>

        {/* 3행: 상표권·저작권 면책 문구 */}
        <p className="text-[11px] text-[var(--t-g500)] leading-relaxed text-center sm:text-left">
          본 게임은 비공식 농구 커리어 시뮬레이션 게임이며, 게임 내 언급되는
          리그·구단·대회 명칭 등 관련 상표 및 지식재산권은 각 권리자에게
          있습니다.
        </p>

        {/* 4행: 서비스 저작권 표시 */}
        <p
          suppressHydrationWarning
          className="text-[11px] text-[var(--t-g400)] tabular-nums text-center sm:text-left"
        >
          © {COPYRIGHT_YEAR} {GAME_NAME}(Road to MVP). All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
