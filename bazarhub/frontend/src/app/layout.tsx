import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '../styles/globals.css';
import { ThemeProvider } from '@components/theme-provider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'BazarHub Bangladesh - Trust-First Commerce Platform',
  description: "Bangladesh's most trusted digital marketplace. Verified sellers, secure payments, and guaranteed trust.",
  keywords: ['bazarhub', 'bangladesh', 'ecommerce', 'marketplace', 'online shopping'],
  authors: [{ name: 'BazarHub Team' }],
  openGraph: {
    title: 'BazarHub Bangladesh',
    description: "Bangladesh's most trusted digital marketplace",
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
