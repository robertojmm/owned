import { Icon, type IconName } from './icon';

export type Tone = 'owned' | 'ebook' | 'other' | 'wanted' | 'neutral';

const TONES: Record<Tone, string> = {
  owned: 'bg-owned/12 text-owned',
  ebook: 'bg-ebook/14 text-ebook',
  other: 'bg-other/12 text-other',
  wanted: 'bg-wanted/12 text-wanted',
  neutral: 'bg-ink/10 text-ink',
};

interface StatusBadgeProps {
  tone: Tone;
  icon: IconName;
  isSmall?: boolean;
  children: string;
}

export function StatusBadge({ tone, icon, isSmall = false, children }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center self-start rounded-full font-semibold ${TONES[tone]} ${
        isSmall ? 'gap-1.5 px-2.5 py-0.5 text-xs' : 'gap-1.5 px-3 py-1.5 text-[13px]'
      }`}
    >
      <Icon name={icon} className={isSmall ? 'size-3.5' : 'size-4'} strokeWidth={2.3} />
      {children}
    </span>
  );
}
