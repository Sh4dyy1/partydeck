'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

const footerCols = [
  { title: 'Product', links: ['Features', 'Pricing', 'Discover', 'Changelog'] },
  { title: 'Company', links: ['About', 'Blog', 'Careers', 'Contact'] },
  { title: 'Resources', links: ['Docs', 'API', 'Status', 'Community'] },
  { title: 'Legal', links: ['Privacy', 'Terms', 'Security', 'Cookies'] },
];

export function CtaFooter() {
  return (
    <footer className="relative px-6 pb-10 pt-16">
      <div className="mx-auto max-w-6xl">
        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="gradient-border relative overflow-hidden rounded-3xl p-12 text-center"
        >
          <div className="absolute inset-0 bg-brand-gradient opacity-[0.08]" />
          <h2 className="relative text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to watch together?
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/60">
            Spin up your first party in under a minute. No credit card required.
          </p>
          <div className="relative mt-8 flex justify-center">
            <Button asChild size="lg" className="group">
              <Link href="/dashboard">
                Create your party
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>
        </motion.div>

        {/* Footer grid */}
        <div className="mt-16 grid grid-cols-2 gap-8 md:grid-cols-6">
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-glow">
                <Play className="h-4 w-4 fill-white text-white" />
              </span>
              <span className="text-lg font-bold">
                Party<span className="text-gradient">Deck</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-white/45">
              Synchronized Twitch watch parties for teams, communities and esports orgs.
            </p>
          </div>
          {footerCols.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-white/80">{col.title}</h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-white/45 transition-colors hover:text-white">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/5 pt-8 text-sm text-white/40 sm:flex-row">
          <span>© {new Date().getFullYear()} PartyDeck. All rights reserved.</span>
          <span>Not affiliated with Twitch Interactive, Inc.</span>
        </div>
      </div>
    </footer>
  );
}
