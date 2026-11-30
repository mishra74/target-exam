import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { LiveStreamViewer } from '@/components/shared/live-stream-viewer';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api';
import { liveStreamsService } from '@/services/live-streams.service';

export default async function LiveStreamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTranslations('liveStreams');
  const stream = await liveStreamsService.get(id).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  return (
    <section className="container max-w-5xl space-y-5 py-10">
      <Link href="/live-streams" className="text-sm font-medium text-primary hover:underline">{t('back')}</Link>
      <LiveStreamViewer key={stream.id} initial={stream} />
    </section>
  );
}
