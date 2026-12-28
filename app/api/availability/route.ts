import { getPublicGroups } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function GET() {
  const groups = await getPublicGroups();
  return Response.json(Object.fromEntries(groups.map(group => [group.id, group.remaining ?? null])), {
    headers: { 'Cache-Control': 'no-store' }
  });
}
