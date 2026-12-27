import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'URL Reachability',
  description: 'Pay-per-call URL reachability checks for AI agents.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
