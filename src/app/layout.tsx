import type { Metadata } from 'next';
import './globals.css';
import AntdRegistry from '@/components/AntdRegistry';

export const metadata: Metadata = {
  title: 'Personal Morning News & GitHub Repo Tracker',
  description: 'AI-powered morning news & GitHub repo tracking dashboard',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">
        <AntdRegistry>{children}</AntdRegistry>
      </body>
    </html>
  );
}
