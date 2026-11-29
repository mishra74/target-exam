'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/use-auth';
import { Link } from '@/i18n/navigation';
import { apiFetch } from '@/lib/api';

interface Course {
  id: string;
  title: string;
  language: 'EN' | 'HI';
  durationSeconds: number;
  qualifyingWpm: number;
  qualifyingWords: number;
}
interface Attempt {
  id: string;
  passage: string;
  durationSeconds: number;
  deadline: number;
  language: Course['language'];
}
interface Result {
  id: string;
  courseTitle: string;
  wordsPerMinute: number;
  correctWords: number;
  accuracy: number;
  qualified: boolean;
}

export default function TypingTestsPage() {
  const { accessToken, status } = useAuth();
  const [courses, setCourses] = useState<Course[]>();
  const [history, setHistory] = useState<Result[]>([]);
  const [attempt, setAttempt] = useState<Attempt>();
  const [result, setResult] = useState<Result>();
  const [remaining, setRemaining] = useState(0);
  const [text, setText] = useState('');
  const latestText = useRef('');
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<Course[]>('/typing/courses', { signal: controller.signal })
      .then(setCourses)
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    const controller = new AbortController();
    apiFetch<Result[]>('/typing/attempts', { token: accessToken, signal: controller.signal })
      .then((loaded) => setHistory((current) => [...current, ...loaded.filter((row) =>
        !current.some(({ id }) => id === row.id),
      )]))
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, [accessToken]);

  async function start(course: Course) {
    if (pending.current || !accessToken) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const startedAt = performance.now();
      const next = await apiFetch<Omit<Attempt, 'deadline' | 'language'>>(
        `/typing/courses/${course.id}/attempts`, { method: 'POST', token: accessToken },
      );
      latestText.current = '';
      setText('');
      setResult(undefined);
      setRemaining(next.durationSeconds);
      setAttempt({ ...next, language: course.language, deadline: startedAt + next.durationSeconds * 1000 });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not start test');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const submit = useCallback(async () => {
    if (!attempt || !accessToken || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const saved = await apiFetch<Result>(`/typing/attempts/${attempt.id}/submit`, {
        method: 'POST', token: accessToken, body: { text: latestText.current },
      });
      setResult(saved);
      setHistory((rows) => [saved, ...rows.filter(({ id }) => id !== saved.id)].slice(0, 50));
      setAttempt(undefined);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not submit test');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, [attempt, accessToken]);

  useEffect(() => {
    if (!attempt) return;
    function tick() {
      setRemaining(Math.max(0, Math.ceil(((attempt?.deadline ?? 0) - performance.now()) / 1000)));
    }
    const interval = window.setInterval(tick, 250);
    const timeout = window.setTimeout(() => void submit(), Math.max(0, attempt.deadline - performance.now()));
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [attempt, submit]);

  return (
    <section className="container space-y-6 py-10">
      <h1 className="text-3xl font-bold">Typing tests</h1>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {status === 'unauthenticated' && <Link className="text-primary underline" href="/login">Sign in to take a typing test</Link>}
      {attempt ? (
        <div className="max-w-3xl space-y-4 rounded-xl border p-5">
          <div className="font-semibold tabular-nums" role="timer">{remaining}s remaining</div>
          <p lang={attempt.language.toLowerCase()} className="select-none whitespace-pre-wrap rounded-lg bg-muted p-4 leading-relaxed">
            {attempt.passage}
          </p>
          <label className="block space-y-2">Type the passage
            <Textarea autoFocus rows={7} value={text} disabled={busy || remaining === 0} spellCheck={false}
              maxLength={15000} autoComplete="off" autoCorrect="off" autoCapitalize="off"
              onPaste={(event) => event.preventDefault()}
              onDrop={(event) => event.preventDefault()}
              onChange={(event) => {
                latestText.current = event.target.value;
                setText(event.target.value);
              }} />
          </label>
          <div className="flex gap-3">
            <Button onClick={() => void submit()} disabled={busy}>{busy ? 'Submitting…' : 'Submit test'}</Button>
            {remaining === 0 && error && <Button variant="outline" onClick={() => setAttempt(undefined)}>Back to courses</Button>}
          </div>
        </div>
      ) : (
        <>
          {result && <p role="status" className="rounded-lg border p-4">
            <strong>{result.qualified ? 'Qualified' : 'Did not qualify'}</strong> · {result.wordsPerMinute} WPM · {result.correctWords} correct words · {result.accuracy}% accuracy
          </p>}
          {courses?.length === 0 && <p>No typing courses are published yet.</p>}
          {!courses && !error && <p>Loading typing courses…</p>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses?.map((course) => (
              <article key={course.id} className="space-y-3 rounded-xl border p-5">
                <h2 className="text-lg font-semibold">{course.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {course.language === 'HI' ? 'Hindi' : 'English'} · {course.durationSeconds}s
                </p>
                <p className="text-sm">Qualify with {course.qualifyingWpm} WPM and {course.qualifyingWords} correct words.</p>
                <Button onClick={() => void start(course)} disabled={busy || !accessToken}>Start test</Button>
              </article>
            ))}
          </div>
        </>
      )}
      {accessToken && history.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">Recent results</h2>
          <ul className="divide-y rounded-xl border">
            {history.map((row) => (
              <li key={row.id} className="flex flex-wrap justify-between gap-2 p-3">
                <span>{row.courseTitle}</span>
                <span>{row.wordsPerMinute} WPM · {row.correctWords} correct words · {row.qualified ? 'Qualified' : 'Did not qualify'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
