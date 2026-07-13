'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { SectionHeading } from './features';

const faqs = [
  {
    q: 'How does the sync actually work?',
    a: 'The host is authoritative. When they play, pause or seek, we broadcast the action with a server timestamp over WebSockets. Each client compensates for its own latency so everyone lands on the same frame.',
  },
  {
    q: 'Do I need a Twitch account?',
    a: 'You can browse public parties without one, but to host or join you sign in with Twitch, Discord or Google. Connecting Twitch also imports the channels you follow.',
  },
  {
    q: 'Is it really watching the live Twitch stream?',
    a: 'Yes — PartyDeck embeds the official Twitch player. We layer sync, chat, voice and host controls on top without re-hosting any video.',
  },
  {
    q: 'Can I make a party private?',
    a: 'Parties can be public, private, password-protected or invite-only. Share a join code or a one-tap invite link.',
  },
  {
    q: 'What happens if my connection drops?',
    a: 'Sockets auto-reconnect and re-request the current playback state, so you snap right back into sync when you return.',
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="relative px-6 py-24">
      <div className="mx-auto max-w-3xl">
        <SectionHeading eyebrow="FAQ" title="Questions, answered" />
        <div className="mt-12 space-y-3">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className="glass overflow-hidden rounded-2xl">
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="font-medium">{f.q}</span>
                  <Plus
                    className={`h-5 w-5 shrink-0 text-primary-400 transition-transform duration-300 ${
                      isOpen ? 'rotate-45' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <p className="px-6 pb-5 text-sm leading-relaxed text-white/60">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
