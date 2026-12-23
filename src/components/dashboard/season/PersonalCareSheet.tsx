'use client';

import React from 'react';
import {
  isPersonalCareAllowedInLeague,
} from '../../../config/balanceConfig';
import {
  getEffectiveCashBalance,
  getPersonalCarePackageCost,
  useCareerStore,
} from '../../../store/useCareerStore';
import {
  PersonalCareId,
  CareerState,
} from '../../../types/game';
import {
  formatCurrencyDetailed,
} from '../../../utils/formatters';
import { Modal } from '../../common/Modal';
import { t } from '../../../i18n';

const PERSONAL_CARE_ITEMS: {
  id: PersonalCareId;
  effect: string;
  title: string;
}[] = [
  {
    id: 'BIOMECH_SKILL_LAB',
    get effect() { return t('dashboard.season.PersonalCareSheet.1'); },
    get title() { return t('dashboard.season.PersonalCareSheet.2'); },
  },
  {
    id: 'REHAB_LOAD_MGMT',
    get effect() { return t('dashboard.season.PersonalCareSheet.3'); },
    get title() { return t('dashboard.season.PersonalCareSheet.4'); },
  },
  {
    id: 'SIGNATURE_SNEAKER_MARKETING',
    get effect() { return t('dashboard.season.PersonalCareSheet.5'); },
    get title() { return t('dashboard.season.PersonalCareSheet.6'); },
  },
];

export function PersonalCareSheet({
  career,
  showPersonalCareSheet,
  setShowPersonalCareSheet,
}: {
  career: CareerState;
  showPersonalCareSheet: boolean;
  setShowPersonalCareSheet: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const purchasePersonalCare = useCareerStore((s) => s.purchasePersonalCare);
  const effectiveCash = getEffectiveCashBalance(career);

  return (
    <>
      <Modal
        open={showPersonalCareSheet}
        title={t('dashboard.season.PersonalCareSheet.7')}
        subtitle={t('dashboard.season.PersonalCareSheet.8', { formatCurrencyDetailed: formatCurrencyDetailed(effectiveCash) })}
        onClose={() => setShowPersonalCareSheet(false)}
        testId="personal-care-desk"
      >
        <div className="divide-y divide-[var(--t-g100)]">
          {PERSONAL_CARE_ITEMS.map((item) => {
            const isPurchased = (career.activePersonalCare || []).includes(
              item.id
            );
            const allowedInLeague = isPersonalCareAllowedInLeague(
              item.id,
              career.league
            );
            const cost = getPersonalCarePackageCost(item.id, career.league);
            const canAfford = effectiveCash >= cost;

            return (
              <div
                key={item.id}
                className="py-3.5 first:pt-1 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[15px] font-bold text-[var(--t-g900)]">
                    {item.title}
                  </div>
                  <div className="text-[12px] text-[var(--t-g500)]">
                    {allowedInLeague ? item.effect : t('dashboard.season.PersonalCareSheet.9')}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid={`care-btn-${item.id}`}
                  disabled={isPurchased || !allowedInLeague || !canAfford}
                  onClick={() => purchasePersonalCare(item.id)}
                  className={`min-h-[44px] px-4 rounded-xl text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer t-tap tabular-nums ${
                    isPurchased
                      ? 'bg-[var(--t-ok-soft)] text-[var(--t-ok)] cursor-default'
                      : !allowedInLeague || !canAfford
                      ? 'bg-[var(--t-g100)] text-[var(--t-g400)] cursor-not-allowed'
                      : 'bg-[var(--t-accent)] text-white'
                  }`}
                >
                  {isPurchased
                    ? t('dashboard.season.PersonalCareSheet.10')
                    : !allowedInLeague
                    ? t('dashboard.season.PersonalCareSheet.11')
                    : formatCurrencyDetailed(cost)}
                </button>
              </div>
            );
          })}
        </div>
      </Modal>
    </>
  );
}
