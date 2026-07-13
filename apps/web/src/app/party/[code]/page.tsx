import type { Metadata } from 'next';
import { WatchParty } from '@/components/party/watch-party';

export const metadata: Metadata = { title: 'Watch Party' };

export default async function PartyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <WatchParty code={code} />;
}
