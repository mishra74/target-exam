'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useLocale } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RequireAuth } from '@/components/shared/require-auth';
import { useAuth } from '@/hooks/use-auth';
import { apiFetch } from '@/lib/api';

type Mode = 'BLACKBOARD' | 'PRACTICAL';
type Avatar = 'FEMALE' | 'MALE';
type Lesson = {
  id: string;
  topic: string;
  mode: Mode;
  avatar: Avatar;
  language: 'EN' | 'HI';
  content: {
    title: string;
    summary: string;
    steps: { title: string; explanation: string; board: string; instruments: string[] }[];
  };
};

export default function TutorPage() {
  return <RequireAuth><Tutor /></RequireAuth>;
}

function Tutor() {
  const { accessToken } = useAuth();
  const locale = useLocale();
  const [topic, setTopic] = useState('');
  const [mode, setMode] = useState<Mode>('BLACKBOARD');
  const [avatar, setAvatar] = useState<Avatar>('FEMALE');
  const [lesson, setLesson] = useState<Lesson>();
  const [history, setHistory] = useState<Lesson[]>([]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [canRead, setCanRead] = useState(false);

  useEffect(() => {
    setCanRead('speechSynthesis' in window);
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    const controller = new AbortController();
    apiFetch<Lesson[]>('/tutor/lessons', { token: accessToken, signal: controller.signal })
      .then((saved) => setHistory((current) =>
        [...current, ...saved.filter(({ id }) => !current.some((row) => row.id === id))].slice(0, 20),
      ))
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, [accessToken]);

  useEffect(() => () => window.speechSynthesis?.cancel(), [lesson?.id, step]);

  function open(saved: Lesson) {
    setLesson(saved);
    setStep(0);
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken || loading) return;
    setLoading(true);
    setError('');
    try {
      const saved = await apiFetch<Lesson>('/tutor/lessons', {
        method: 'POST',
        token: accessToken,
        body: { topic, mode, avatar, language: locale === 'hi' ? 'HI' : 'EN' },
      });
      open(saved);
      setHistory((previous) => [saved, ...previous.filter(({ id }) => id !== saved.id)].slice(0, 20));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not generate the lesson');
    } finally {
      setLoading(false);
    }
  }

  const current = lesson?.content.steps[step];

  function readStep() {
    if (!current || !lesson) return;
    const speech = new SpeechSynthesisUtterance(current.explanation);
    speech.lang = lesson.language === 'HI' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
  }

  return (
    <section className="container space-y-6 py-10">
      <h1 className="text-3xl font-bold">AI Tutor</h1>
      <form onSubmit={generate} className="grid gap-3 rounded-xl border p-4 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
        <label className="grid gap-1 text-sm font-medium">Topic
          <Input required minLength={2} maxLength={180} value={topic}
            placeholder="What would you like to learn?"
            onChange={(event) => setTopic(event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-medium">Lesson mode
          <select className="h-10 rounded-md border bg-background px-3" value={mode}
            onChange={(event) => setMode(event.target.value as Mode)}>
            <option value="BLACKBOARD">Blackboard</option>
            <option value="PRACTICAL">Practical demonstration</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">Tutor avatar
          <select className="h-10 rounded-md border bg-background px-3" value={avatar}
            onChange={(event) => setAvatar(event.target.value as Avatar)}>
            <option value="FEMALE">Female tutor</option>
            <option value="MALE">Male tutor</option>
          </select>
        </label>
        <Button type="submit" disabled={loading || !accessToken}>
          {loading ? 'Preparing lesson…' : 'Start lesson'}
        </Button>
      </form>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {lesson && current && (
        <article className="space-y-5 rounded-2xl border p-4 sm:p-6" lang={lesson.language.toLowerCase()}>
          <header className="flex items-start gap-4">
            <span className="rounded-full bg-muted p-3 text-4xl" role="img"
              aria-label={lesson.avatar === 'FEMALE' ? 'Female tutor avatar' : 'Male tutor avatar'}>
              {lesson.avatar === 'FEMALE' ? '👩‍🏫' : '👨‍🏫'}
            </span>
            <div>
              <h2 className="text-2xl font-semibold">{lesson.content.title}</h2>
              <p className="text-muted-foreground">{lesson.content.summary}</p>
            </div>
          </header>
          <div className="space-y-3 rounded-xl border-4 border-amber-800 bg-emerald-950 p-5 text-emerald-50 sm:p-7" aria-live="polite">
            <h3 className="text-xl font-semibold">{current.title}</h3>
            <p className="whitespace-pre-wrap leading-relaxed">{current.board}</p>
            {lesson.mode === 'PRACTICAL' && current.instruments.length > 0 && (
              <ul aria-label="Instruments" className="flex flex-wrap gap-2 pt-2">
                {current.instruments.map((instrument, index) => (
                  <li key={index} className="rounded-md border border-emerald-600 bg-emerald-900 px-3 py-2">{instrument}</li>
                ))}
              </ul>
            )}
          </div>
          <p className="whitespace-pre-wrap leading-relaxed">{current.explanation}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>Previous</Button>
            <span className="text-sm text-muted-foreground">{step + 1} / {lesson.content.steps.length}</span>
            <Button variant="outline" disabled={step + 1 === lesson.content.steps.length} onClick={() => setStep(step + 1)}>Next</Button>
            {canRead && <Button variant="ghost" onClick={readStep}>Read aloud</Button>}
          </div>
        </article>
      )}
      {history.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Recent lessons</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((saved) => (
              <button key={saved.id} type="button" onClick={() => open(saved)} aria-pressed={lesson?.id === saved.id}
                className="rounded-lg border p-3 text-left hover:bg-muted aria-pressed:border-primary">
                <span className="block font-medium">{saved.content.title}</span>
                <span className="text-sm text-muted-foreground">{saved.topic}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
