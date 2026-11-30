import { getFormatter, getTranslations } from 'next-intl/server';
import { Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { liveStreamsService } from '@/services/live-streams.service';

export default async function LiveStreamsPage() {
  const [t, format, streams] = await Promise.all([
    getTranslations('liveStreams'), getFormatter(), liveStreamsService.list(),
  ]);
  return (
    <section className="container space-y-6 py-10">
      <header>
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <p className="mt-2 text-muted-foreground">{t('subtitle')}</p>
      </header>
      {streams.length === 0 && <p className="rounded-xl border bg-card p-6">{t('empty')}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {streams.map((stream) => (
          <article key={stream.id} className="space-y-3 rounded-xl border bg-card p-5">
            <div className={`flex items-center gap-2 text-sm font-medium ${stream.status === 'LIVE' ? 'text-destructive' : 'text-muted-foreground'}`}>
              <Radio className="size-4" aria-hidden />
              {t(stream.status)}
            </div>
            <h2 className="text-lg font-semibold">{stream.title}</h2>
            {stream.scheduledAt && (
              <time dateTime={stream.scheduledAt} className="block text-sm text-muted-foreground">
                {format.dateTime(new Date(stream.scheduledAt), { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} IST
              </time>
            )}
            {stream.description && <p className="line-clamp-3 text-sm text-muted-foreground">{stream.description}</p>}
            <Button variant={stream.status === 'LIVE' ? 'default' : 'outline'} asChild>
              <Link href={`/live-streams/${stream.id}`}>{t(stream.status === 'LIVE' ? 'watch' : 'view')}</Link>
            </Button>
          </article>
        ))}
      </div>
    </section>
  );
}
