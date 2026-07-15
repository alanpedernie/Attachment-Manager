/**
 * Agent badge component — renders a visual badge based on badge tier.
 * Tiers: new_agent → verified → trusted → gold → platinum
 */

interface AgentBadgeProps {
  badge: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const BADGE_CONFIG: Record<string, {
  emoji: string;
  labelSo: string;
  labelEn: string;
  className: string;
}> = {
  new_agent: {
    emoji: '🌱',
    labelSo: 'Wakiil Cusub',
    labelEn: 'New Agent',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  verified: {
    emoji: '✓',
    labelSo: 'La Xaqiijiyay',
    labelEn: 'Verified',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  trusted: {
    emoji: '🛡️',
    labelSo: 'La Aaminsan Yahay',
    labelEn: 'Trusted',
    className: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  gold: {
    emoji: '⭐',
    labelSo: 'Dahab',
    labelEn: 'Gold',
    className: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  platinum: {
    emoji: '💎',
    labelSo: 'Blaatinum',
    labelEn: 'Platinum',
    className: 'bg-violet-100 text-violet-800 border-violet-300',
  },
};

const SIZE_CLASS = {
  sm: 'text-[10px] px-1.5 py-0.5 gap-0.5',
  md: 'text-xs px-2 py-0.5 gap-1',
  lg: 'text-sm px-3 py-1 gap-1.5',
};

export function AgentBadge({ badge, size = 'md', showLabel = true }: AgentBadgeProps) {
  const cfg = BADGE_CONFIG[badge] ?? BADGE_CONFIG['new_agent']!;
  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium ${cfg.className} ${SIZE_CLASS[size]}`}
      title={`${cfg.labelSo} — ${cfg.labelEn}`}
    >
      <span>{cfg.emoji}</span>
      {showLabel && <span>{cfg.labelEn}</span>}
    </span>
  );
}

export function badgeLabel(badge: string): { so: string; en: string } {
  const cfg = BADGE_CONFIG[badge] ?? BADGE_CONFIG['new_agent']!;
  return { so: cfg.labelSo, en: cfg.labelEn };
}
