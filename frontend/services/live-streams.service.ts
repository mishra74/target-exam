import { apiFetch } from '@/lib/api';

export type LiveStream = {
  id: string;
  title: string;
  description: string;
  provider: 'HLS' | 'YOUTUBE';
  status: 'LIVE' | 'SCHEDULED' | 'ENDED';
  scheduledAt: string | null;
};

export type LiveStreamDetail = LiveStream & { playback: string | null };

export const liveStreamsService = {
  list: () => apiFetch<LiveStream[]>('/live-streams'),
  get: (id: string, signal?: AbortSignal) =>
    apiFetch<LiveStreamDetail>(`/live-streams/${encodeURIComponent(id)}`, { signal }),
};
