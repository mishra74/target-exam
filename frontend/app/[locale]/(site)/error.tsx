'use client';

import { useLocale } from 'next-intl';
import { Button } from '@/components/ui/button';

export default function SiteError({ reset }: { reset: () => void }) {
  const hindi = useLocale() === 'hi';
  return (
    <section className="container space-y-4 py-12" role="alert">
      <h1 className="text-2xl font-bold">{hindi ? 'सामग्री लोड नहीं हो सकी' : 'Could not load content'}</h1>
      <Button onClick={reset}>{hindi ? 'फिर से कोशिश करें' : 'Try again'}</Button>
    </section>
  );
}
