import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/hooks/use-auth';
import '../../brand/theme.css';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Target ExamTak Admin', template: '%s | Target ExamTak Admin' },
  description: 'Content and operations console for Target ExamTak.',
  icons: { icon: '/logo.png' },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans" suppressHydrationWarning>
        <AuthProvider>
          {children}
          <Toaster richColors position="top-center" />
        </AuthProvider>
      </body>
    </html>
  );
}
