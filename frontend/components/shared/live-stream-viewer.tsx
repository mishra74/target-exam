'use client';

import { useEffect, useRef, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { liveStreamsService, type LiveStreamDetail } from '@/services/live-streams.service';

export function LiveStreamViewer({ initial }: { initial: LiveStreamDetail }) {
  const t = useTranslations('liveStreams');
  const format = useFormatter();
  const [stream, setStream] = useState<LiveStreamDetail | null>(initial);

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    const timer = window.setInterval(async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const updated = await liveStreamsService.get(initial.id, controller.signal);
        if (!controller.signal.aborted) setStream(updated);
      } catch (error) {
        if (!controller.signal.aborted && error instanceof ApiError && error.status === 404) setStream(null);
      } finally {
        pending = false;
      }
    }, 15_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [initial.id]);

  if (!stream) return <p role="status" className="rounded-xl border p-6">{t('removed')}</p>;

  return (
    <article className="space-y-4">
      <header className="space-y-2">
        <p aria-live="polite" className={stream.status === 'LIVE' ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
          {t(stream.status)}
        </p>
        <h1 className="text-3xl font-bold">{stream.title}</h1>
        {stream.scheduledAt && (
          <time dateTime={stream.scheduledAt} className="block text-sm text-muted-foreground">
            {format.dateTime(new Date(stream.scheduledAt), { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} IST
          </time>
        )}
      </header>
      {stream.status === 'LIVE' && stream.playback ? (
        stream.provider === 'YOUTUBE' ? (
          <div className="space-y-2">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(stream.playback)}`}
              title={stream.title} allow="encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin" allowFullScreen
              className="aspect-video w-full rounded-xl bg-black"
            />
            <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(stream.playback)}`}
              target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">{t('fallback')}</a>
          </div>
        ) : <HlsPlayer key={stream.playback} source={stream.playback} title={stream.title} />
      ) : (
        <p role="status" className="rounded-xl border bg-card p-6">
          {t(stream.status === 'ENDED' ? 'ended' : 'waiting')}
        </p>
      )}
      {stream.description && <p className="whitespace-pre-wrap text-muted-foreground">{stream.description}</p>}
    </article>
  );
}

function HlsPlayer({ source, title }: { source: string; title: string }) {
  const t = useTranslations('liveStreams');
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let active = true;
    let destroy: (() => void) | undefined;
    const onError = () => { if (active) setError(true); };
    element.addEventListener('error', onError);

    if (element.canPlayType('application/vnd.apple.mpegurl')) {
      element.src = source;
    } else {
      import('hls.js').then(({ default: Hls }) => {
        if (!active) return;
        if (!Hls.isSupported()) return onError();
        const hls = new Hls();
        destroy = () => hls.destroy();
        hls.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) onError(); });
        hls.attachMedia(element);
        hls.loadSource(source);
      }).catch(onError);
    }

    return () => {
      active = false;
      element.removeEventListener('error', onError);
      destroy?.();
      element.removeAttribute('src');
      element.load();
    };
  }, [source, attempt]);

  return (
    <div className="space-y-2">
      <video ref={video} aria-label={title} controls playsInline className="aspect-video w-full rounded-xl bg-black" />
      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="text-destructive">{t('playbackError')}</p>
          <Button variant="outline" onClick={() => { setError(false); setAttempt((value) => value + 1); }}>{t('retry')}</Button>
        </div>
      )}
    </div>
  );
}
