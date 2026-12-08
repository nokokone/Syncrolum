import { ReactNode } from 'react';
import { PlatformLayout } from '@/components/platform/PlatformLayout';

export default function PlatformRootLayout({ children }: { children: ReactNode }) {
  return <PlatformLayout>{children}</PlatformLayout>;
}
