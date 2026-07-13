'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Pause,
  Play,
  RotateCcw,
  Send,
  Signal,
  Users,
  Volume2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getPartySocket } from '@/lib/socket';

interface ChatMessage {
  id: string;
  content: string;
  author?: { username: string; avatarUrl?: string | null };
}

const TWITCH_PARENT = process.env.NEXT_PUBLIC_TWITCH_PARENT ?? 'localhost';

/**
 * Watch-party client shell: embedded Twitch player + host sync controls +
 * realtime chat. Wires to the Socket.IO `/party` namespace. Falls back to a
 * local demo state when the API is unavailable so the route always renders.
 */
export function WatchParty({ code }: { code: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', content: 'Welcome to the party 🎉', author: { username: 'system' } },
  ]);
  const [draft, setDraft] = useState('');
  const [playing, setPlaying] = useState(true);
  const [health, setHealth] = useState<'good' | 'syncing'>('good');
  const channel = 'esl_csgo'; // TODO: hydrate from GET /parties/:code
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const socket = getPartySocket();
    socket.emit('party:join', { code });

    socket.on('chat:message', (m: ChatMessage) => setMessages((prev) => [...prev, m]));
    socket.on('sync:apply', ({ action }: { action: string }) => {
      setHealth('syncing');
      setPlaying(action === 'PLAY' || action === 'SEEK');
      setTimeout(() => setHealth('good'), 600);
    });

    return () => {
      socket.emit('party:leave', { code });
      socket.off('chat:message');
      socket.off('sync:apply');
    };
  }, [code]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const send = () => {
    if (!draft.trim()) return;
    getPartySocket().emit('chat:send', { code, content: draft });
    // optimistic echo
    setMessages((p) => [...p, { id: crypto.randomUUID(), content: draft, author: { username: 'You' } }]);
    setDraft('');
  };

  const hostAction = (action: 'PLAY' | 'PAUSE' | 'REPLAY') => {
    getPartySocket().emit('sync:action', { code, action, position: 0 });
    if (action !== 'REPLAY') setPlaying(action === 'PLAY');
  };

  return (
    <div className="flex h-screen flex-col bg-canvas">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-white/5 px-5 py-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-sm font-semibold">IEM Cologne Grand Final Watch</h1>
            <p className="text-xs text-white/45">
              #{code} · Counter-Strike 2 · <span className="text-primary-400">Public</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-white/55">
          <span className="flex items-center gap-1.5">
            <Signal className={`h-3.5 w-3.5 ${health === 'good' ? 'text-emerald-400' : 'text-amber-400'}`} />
            {health === 'good' ? 'Sync healthy' : 'Re-syncing…'}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" /> 84
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Player + controls */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative flex-1 bg-black">
            <iframe
              title="Twitch player"
              src={`https://player.twitch.tv/?channel=${channel}&parent=${TWITCH_PARENT}&muted=false`}
              className="h-full w-full"
              allowFullScreen
            />
          </div>
          {/* Host sync bar */}
          <div className="flex items-center gap-2 border-t border-white/5 bg-white/[0.02] px-4 py-3">
            <Button size="icon" variant="glass" onClick={() => hostAction(playing ? 'PAUSE' : 'PLAY')}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>
            <Button size="icon" variant="glass" onClick={() => hostAction('REPLAY')}>
              <RotateCcw className="h-4 w-4" />
            </Button>
            <div className="mx-2 h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-1/3 rounded-full bg-brand-gradient" />
            </div>
            <Volume2 className="h-4 w-4 text-white/50" />
            <span className="ml-2 rounded-full bg-red-500/90 px-2 py-0.5 text-[10px] font-semibold">
              LIVE
            </span>
          </div>
        </div>

        {/* Chat */}
        <aside className="hidden w-80 shrink-0 flex-col border-l border-white/5 md:flex">
          <div className="border-b border-white/5 px-4 py-3 text-sm font-semibold">Party chat</div>
          <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto p-3">
            {messages.map((m) => (
              <div key={m.id} className="rounded-xl bg-white/[0.04] px-3 py-2 text-sm">
                <span className="font-semibold text-primary-400">{m.author?.username ?? 'anon'}</span>{' '}
                <span className="text-white/75">{m.content}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 border-t border-white/5 p-3">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Send a message…"
              className="h-10 flex-1 rounded-full border border-white/10 bg-white/5 px-4 text-sm outline-none placeholder:text-white/35 focus:border-primary/50"
            />
            <Button size="icon" onClick={send}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
