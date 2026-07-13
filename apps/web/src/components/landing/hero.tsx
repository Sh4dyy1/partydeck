'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, Sparkles, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.15 + i * 0.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  }),
};

export function Hero() {
  return (
    <section className="relative flex min-h-screen items-center justify-center px-6 pt-28">
      <div className="mx-auto max-w-4xl text-center">
        <motion.div
          custom={0}
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/70 backdrop-blur"
        >
          <Sparkles className="h-3.5 w-3.5 text-primary-400" />
          Frame-accurate sync · Realtime chat · Voice rooms
        </motion.div>

        <motion.h1
          custom={1}
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="text-balance text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl"
        >
          Watch Twitch{' '}
          <span className="relative whitespace-nowrap">
            <span className="text-gradient">Together</span>
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 1, duration: 0.8, ease: 'easeOut' }}
              className="absolute -bottom-2 left-0 h-1 w-full origin-left rounded-full bg-brand-gradient"
            />
          </span>
        </motion.h1>

        <motion.p
          custom={2}
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="mx-auto mt-6 max-w-2xl text-balance text-lg text-white/60 sm:text-xl"
        >
          Create synchronized watch parties with your team. Everyone stays in perfect sync —
          pause, seek and replay together, with chat and voice built in.
        </motion.p>

        <motion.div
          custom={3}
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Button asChild size="lg" className="group w-full sm:w-auto">
            <Link href="/dashboard">
              Create Party
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
          <Button asChild variant="glass" size="lg" className="w-full sm:w-auto">
            <Link href="#discover">
              <Compass className="h-4 w-4" />
              Explore Parties
            </Link>
          </Button>
        </motion.div>

        <motion.div
          custom={4}
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="mt-8 flex items-center justify-center gap-2 text-sm text-white/40"
        >
          <Users className="h-4 w-4" />
          <span>Trusted by 40,000+ viewers across 1,200 communities</span>
        </motion.div>

        {/* Floating preview card */}
        <motion.div
          initial={{ opacity: 0, y: 60, rotateX: 12 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ delay: 0.7, duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="gradient-border mx-auto mt-16 max-w-3xl rounded-2xl p-2"
        >
          <div className="glass overflow-hidden rounded-2xl">
            <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
              <span className="h-3 w-3 rounded-full bg-secondary/70" />
              <span className="h-3 w-3 rounded-full bg-primary/70" />
              <span className="h-3 w-3 rounded-full bg-accent/70" />
              <span className="ml-3 flex items-center gap-1.5 text-xs text-white/40">
                <span className="h-1.5 w-1.5 animate-pulse-slow rounded-full bg-red-500" />
                LIVE · IEM Cologne Grand Final · 48.2k watching
              </span>
            </div>
            <div className="grid grid-cols-3">
              <div className="col-span-2 flex aspect-video items-center justify-center bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 backdrop-blur">
                  <div className="ml-1 h-0 w-0 border-y-8 border-l-[14px] border-y-transparent border-l-white" />
                </div>
              </div>
              <div className="hidden flex-col gap-2 border-l border-white/5 p-3 sm:flex">
                {['nova: insane clutch 🔥', 'kai: 1v3 no way', 'mira: rewind that', 'You: gg'].map(
                  (m, i) => (
                    <div key={i} className="rounded-lg bg-white/5 px-2.5 py-1.5 text-left text-xs text-white/70">
                      {m}
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
