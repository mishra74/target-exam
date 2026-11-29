'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/use-auth';
import { apiFetch } from '@/lib/api';

const empty = {
  title: '', language: 'EN', passage: '', durationSeconds: 60,
  qualifyingWpm: 25, qualifyingWords: 25, published: false,
};
type Course = typeof empty & { id: string };
const path = '/typing/admin/courses';

export default function TypingCoursesPage() {
  const { accessToken } = useAuth();
  const [courses, setCourses] = useState<Course[]>();
  const [editing, setEditing] = useState<string>();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    const controller = new AbortController();
    apiFetch<Course[]>(path, { token: accessToken, signal: controller.signal })
      .then(setCourses)
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, [accessToken]);

  function edit(course?: Course) {
    setEditing(course?.id);
    setForm(course ? {
      title: course.title, language: course.language, passage: course.passage,
      durationSeconds: course.durationSeconds, qualifyingWpm: course.qualifyingWpm,
      qualifyingWords: course.qualifyingWords, published: course.published,
    } : empty);
    setError('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = await apiFetch<Course>(editing ? `${path}/${editing}` : path, {
        token: accessToken, method: editing ? 'PUT' : 'POST', body: form,
      });
      setCourses((previous) => [...(previous ?? []).filter(({ id }) => id !== saved.id), saved]
        .sort((a, b) => a.title.localeCompare(b.title)));
      edit(saved);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save course');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold">Typing courses</h1>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <div className="grid gap-6 lg:grid-cols-[minmax(220px,1fr)_2fr]">
        <div className="space-y-3">
          <Button onClick={() => edit()} disabled={saving}>New course</Button>
          {courses?.length === 0 && <p>No typing courses yet.</p>}
          {courses?.map((course) => (
            <button key={course.id} type="button" onClick={() => edit(course)} disabled={saving}
              aria-pressed={editing === course.id}
              className="block w-full rounded-lg border p-3 text-left aria-pressed:border-primary">
              <span className="block font-medium">{course.title}</span>
              <span className="text-sm text-muted-foreground">{course.published ? 'Published' : 'Draft'}</span>
            </button>
          ))}
        </div>
        <form onSubmit={save} className="space-y-4 rounded-xl border p-5">
          <h2 className="text-lg font-semibold">{editing ? 'Edit course' : 'Create course'}</h2>
          <label className="block space-y-1">Course title
            <Input required maxLength={191} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="block space-y-1">Language
            <select className="block rounded-md border bg-background p-2" value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}>
              <option value="EN">English</option><option value="HI">Hindi</option>
            </select>
          </label>
          <label className="block space-y-1">Typing passage
            <Textarea required rows={7} maxLength={10000} value={form.passage}
              onChange={(e) => setForm({ ...form, passage: e.target.value })} />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label>Duration (seconds)
              <Input required type="number" min={10} max={3600} value={form.durationSeconds}
                onChange={(e) => setForm({ ...form, durationSeconds: e.target.valueAsNumber || 0 })} />
            </label>
            <label>Qualifying WPM
              <Input required type="number" min={1} max={500} value={form.qualifyingWpm}
                onChange={(e) => setForm({ ...form, qualifyingWpm: e.target.valueAsNumber || 0 })} />
            </label>
            <label>Minimum correct words
              <Input required type="number" min={1} value={form.qualifyingWords}
                onChange={(e) => setForm({ ...form, qualifyingWords: e.target.valueAsNumber || 0 })} />
            </label>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })} />
            Publish for students
          </label>
          <Button type="submit" disabled={saving || !accessToken}>{saving ? 'Saving…' : 'Save course'}</Button>
        </form>
      </div>
    </section>
  );
}
