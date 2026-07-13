import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'PartyDeck — Watch Twitch Together',
    template: '%s · PartyDeck',
  },
  description:
    'Create synchronized Twitch watch parties with your team. Realtime chat, voice, host controls and frame-accurate sync.',
  keywords: ['twitch', 'watch party', 'esports', 'vod review', 'sync', 'streaming'],
  openGraph: {
    title: 'PartyDeck — Watch Twitch Together',
    description: 'Synchronized Twitch watch parties for teams and communities.',
    type: 'website',
    siteName: 'PartyDeck',
  },
  metadataBase: new URL('https://partydeck.app'),
};

export const viewport: Viewport = {
  themeColor: '#090909',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-canvas font-sans antialiased">{children}</body>
    </html>
  );
}
