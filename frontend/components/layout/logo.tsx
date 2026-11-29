import Image from 'next/image';
import brandImage from '@/public/logo.png';
import { cn } from '@/lib/utils';

export function Logo({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <Image
        src={brandImage}
        alt={iconOnly ? 'Target ExamTak' : ''}
        width={40}
        height={40}
        className="size-10 shrink-0 object-contain"
      />
      {!iconOnly && (
        <span className="text-lg font-extrabold tracking-tight text-foreground">
          Target ExamTak
        </span>
      )}
    </span>
  );
}
