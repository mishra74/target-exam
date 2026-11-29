import Image from 'next/image';
import logo from '@/public/logo.png';

export function AdminBrand({ stacked = false }: { stacked?: boolean }) {
  const size = stacked ? 96 : 48;

  return (
    <span className={stacked ? 'flex flex-col items-center gap-2' : 'flex items-center gap-2'}>
      <Image src={logo} alt="" width={size} height={size} className="shrink-0 object-contain" />
      <span className="font-bold">Target ExamTak Admin</span>
    </span>
  );
}
