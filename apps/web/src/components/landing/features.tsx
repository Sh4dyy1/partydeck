'use client';

import { motion } from 'framer-motion';
import {
  MessageSquare,
  Mic,
  Radio,
  ShieldCheck,
  Timer,
  Users2,
} from 'lucide-react';

const features = [
  {
    icon: Timer,
    title: 'Frame-accurate sync',
    body: 'Host-authoritative playback with latency compensation keeps every viewer within milliseconds.',
    span: 'md:col-span-2',
  },
  {
    icon: MessageSquare,
    title: 'Realtime chat',
    body: 'Typing indicators, mentions, emotes, GIFs, pinned messages and moderation tools.',
    span: '',
  },
  {
    icon: Mic,
    title: 'Voice rooms',
    body: 'Drop into a voice channel with your party — no third-party apps.',
    span: '',
  },
  {
    icon: Users2,
    title: 'Host controls',
    body: 'Kick, mute, promote moderators, pause sync and change streams on the fly.',
    span: 'md:col-span-2',
  },
  {
    icon: Radio,
    title: 'Twitch native',
    body: 'Helix API, EventSub live alerts and auto-import of the channels you follow.',
    span: '',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise security',
    body: 'JWT + rotating refresh tokens, rate limiting, RBAC and full audit logs.',
    span: 'md:col-span-2',
  },
];

export function Features() {
  return (
    <section id="features" className="relative px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Everything you need"
          title="Built for teams that watch together"
          subtitle="From casual squads to pro esports review sessions — PartyDeck scales with you."
        />
        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (i % 3) * 0.1, duration: 0.6 }}
              className={`group glass relative overflow-hidden rounded-2xl p-7 ${f.span}`}
            >
              <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-primary/10 blur-2xl transition-opacity duration-500 group-hover:opacity-100 opacity-0" />
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gradient/10 ring-1 ring-white/10">
                <f.icon className="h-5 w-5 text-primary-400" />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/55">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="mx-auto max-w-2xl text-center"
    >
      <span className="text-sm font-semibold uppercase tracking-widest text-primary-400">
        {eyebrow}
      </span>
      <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-4 text-white/55">{subtitle}</p>}
    </motion.div>
  );
}
