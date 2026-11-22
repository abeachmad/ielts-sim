import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CD-IELTS Simulator',
  description: 'Authentic computer-delivered IELTS practice environment',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
