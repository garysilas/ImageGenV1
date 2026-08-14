import type { Metadata } from 'next';
import { DM_Sans, Sansation } from 'next/font/google';
import './globals.css';

const sansation = Sansation({
  variable: '--font-sansation',
  subsets: ['latin'],
  weight: ['400', '700'],
});

const dmSans = DM_Sans({
  variable: '--font-dm-sans',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'ImageGen',
  description: 'A quiet creative canvas for AI image generation.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${sansation.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
