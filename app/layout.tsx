import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import './globals.css';

const font = Manrope({ subsets: ['latin'], weight: ['400', '500', '700'] });

export const metadata: Metadata = {
  title: 'TOP B-04-05 · Dichter4',
  description: 'Begehbares 3D-Modell unserer Wohnung',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body className={font.className}>{children}</body>
    </html>
  );
}
