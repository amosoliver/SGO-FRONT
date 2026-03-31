import './globals.css';

import { Analytics } from '@vercel/analytics/next';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';

import { AuthProvider } from '@/src/components/auth-provider';
import { AuthShell } from '@/src/components/auth-shell';
import { SweetAlertProvider } from '@/src/components/sweet-alert-provider';
import { ThemeProvider } from '@/src/components/theme-provider';

const _geist = Geist({ subsets: ['latin'] });
const _geistMono = Geist_Mono({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SGC - Sistema de Gerenciamento de Coral',
  description: 'Sistema completo para gerenciamento de corais, eventos, obras e membros',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <SweetAlertProvider>
            <AuthProvider>
              <AuthShell>{children}</AuthShell>
            </AuthProvider>
          </SweetAlertProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
