'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/use-auth';
import { apiFetch } from '@/lib/api';

const endpoint = '/live-streams/admin';
const statuses = { DRAFT: 'Draft', SCHEDULED: 'Scheduled', LIVE: 'Live', ENDED: 'Ended' } as const;
type Status = keyof typeof statuses;
type Provider = 'HLS' | 'YOUTUBE';
type Form = {
  title: string;
  description: string;
  provider: Provider;
  playback: string;
  status: Status;
  scheduledAt: string;
};
type Stream = Omit<Form, 'scheduledAt'> & { id: string; scheduledAt: string | null };
const empty: Form = { title: '', description: '', provider: 'YOUTUBE', playback: '', status: 'DRAFT', scheduledAt: '' };

function toLocalInput(iso: string | null) {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function LiveStreamsPage() {
  const { accessToken } = useAuth();
  const [rows, setRows] = useState<Stream[]>();
  const [editing, setEditing] = useState<string>();
  const [form, setForm] = useState<Form>(empty);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    const controller = new AbortController();
    apiFetch<Stream[]>(endpoint, { token: accessToken, signal: controller.signal })
      .then((loaded) => setRows((current) => current ?? loaded))
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, [accessToken]);

  function edit(row?: Stream) {
    setEditing(row?.id);
    if (row) {
      const { title, description, provider, playback, status, scheduledAt } = row;
      setForm({ title, description, provider, playback, status, scheduledAt: toLocalInput(scheduledAt) });
    } else setForm(empty);
    setError('');
    setMessage('');
  }

  function field<K extends keyof Form>(name: K, value: Form[K]) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken || saving) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const saved = await apiFetch<Stream>(editing ? `${endpoint}/${editing}` : endpoint, {
        token: accessToken,
        method: editing ? 'PUT' : 'POST',
        body: { ...form, scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null },
      });
      setRows((current) => [saved, ...(current ?? []).filter(({ id }) => id !== saved.id)]);
      edit(saved);
      setMessage(`Stream saved as ${statuses[saved.status].toLowerCase()}.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save the stream.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-5">
      <PageHeader title="Live streams" description="Schedule and publish broadcasts for the student app." />
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {message && <p role="status" className="text-success">{message}</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(220px,1fr)_2fr]">
        <div className="space-y-3">
          <Button type="button" disabled={saving} onClick={() => edit()}>New stream</Button>
          {!rows && !error && <p className="text-sm text-muted-foreground">Loading streams…</p>}
          {rows?.length === 0 && <p className="text-sm text-muted-foreground">No streams yet.</p>}
          {rows?.map((row) => (
            <button key={row.id} type="button" onClick={() => edit(row)} disabled={saving}
              aria-pressed={editing === row.id}
              className="block w-full rounded-lg border bg-card p-3 text-left hover:bg-secondary aria-pressed:border-primary">
              <span className="block font-medium">{row.title}</span>
              <span className="text-sm text-muted-foreground">
                {statuses[row.status]}{row.scheduledAt ? ` · ${new Date(row.scheduledAt).toLocaleString()}` : ''}
              </span>
            </button>
          ))}
        </div>
        <form onSubmit={save} className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">{editing ? 'Edit stream' : 'Create stream'}</h2>
          <fieldset disabled={saving} className="space-y-4">
            <label className="block space-y-1">Title
              <Input required maxLength={160} value={form.title} onChange={(e) => field('title', e.target.value)} />
            </label>
            <label className="block space-y-1">Description
              <Textarea rows={4} maxLength={2000} value={form.description} onChange={(e) => field('description', e.target.value)} />
            </label>
            <label className="block space-y-1">Playback provider
              <select className="block w-full rounded-md border bg-background p-2" value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value as Provider, playback: '' })}>
                <option value="YOUTUBE">YouTube Live</option>
                <option value="HLS">HLS</option>
              </select>
            </label>
            <label className="block space-y-1">
              {form.provider === 'YOUTUBE' ? 'YouTube live link or video ID' : 'Public HTTPS HLS playback URL'}
              <Input required maxLength={2048} type={form.provider === 'HLS' ? 'url' : 'text'}
                value={form.playback} onChange={(e) => field('playback', e.target.value)} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">Status
                <select className="block w-full rounded-md border bg-background p-2" value={form.status}
                  onChange={(e) => field('status', e.target.value as Status)}>
                  {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="block space-y-1">Scheduled start (your local time)
                <Input type="datetime-local" required={form.status === 'SCHEDULED'} value={form.scheduledAt}
                  onChange={(e) => field('scheduledAt', e.target.value)} />
              </label>
            </div>
          </fieldset>
          <p className="text-sm text-muted-foreground">Start broadcasting with your provider, then set the status to Live. Set it to Ended when the broadcast finishes.</p>
          <Button type="submit" disabled={saving || !accessToken}>{saving ? 'Saving…' : 'Save stream'}</Button>
        </form>
      </div>
    </section>
  );
}
