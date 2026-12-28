import { useTranslations } from 'next-intl';
import type { BookGroup } from '@/data/groups';

export default function GroupStatus({ group }: { group: BookGroup }) {
  const t = useTranslations('Groups');
  return <span role="status">{group.remaining === null ? t('unknown')
    : group.enrollment === 'open' && group.remaining !== undefined
      ? t('places', { count: group.remaining }) : t(group.enrollment)}</span>;
}
