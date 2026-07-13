'use client';

import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { SectionHeading } from './features';

const testimonials = [
  {
    quote:
      'We run every VOD review through PartyDeck now. The sync is flawless and the host controls save us hours.',
    name: 'Ava Reyes',
    role: 'Coach · Nova Esports',
  },
  {
    quote:
      'Finally a watch party tool that feels premium. Voice + chat + perfect sync in one clean interface.',
    name: 'Kai Tanaka',
    role: 'Community Lead · 42k members',
  },
  {
    quote:
      'Set up a private party, dropped an invite link, and 30 people joined in seconds. Zero friction.',
    name: 'Mira Osei',
    role: 'Streamer · Partner',
  },
];

export function Testimonials() {
  return (
    <section className="relative px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="Loved by communities" title="What players are saying" />
        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <motion.figure
              key={t.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.6 }}
              className="glass flex flex-col rounded-2xl p-7"
            >
              <div className="mb-4 flex gap-0.5">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star key={s} className="h-4 w-4 fill-primary-400 text-primary-400" />
                ))}
              </div>
              <blockquote className="flex-1 text-sm leading-relaxed text-white/75">
                “{t.quote}”
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-gradient text-sm font-bold">
                  {t.name.charAt(0)}
                </span>
                <div>
                  <div className="text-sm font-semibold">{t.name}</div>
                  <div className="text-xs text-white/45">{t.role}</div>
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
