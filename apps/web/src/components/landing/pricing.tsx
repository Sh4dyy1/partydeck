'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SectionHeading } from './features';
import { cn } from '@/lib/utils';

const tiers = [
  {
    name: 'Starter',
    price: '$0',
    period: '/forever',
    desc: 'For friends and small squads.',
    features: ['Up to 10 viewers', 'Public & private parties', 'Realtime chat', 'Basic host controls'],
    cta: 'Start free',
    featured: false,
  },
  {
    name: 'Pro',
    price: '$12',
    period: '/mo',
    desc: 'For communities and creators.',
    features: [
      'Up to 250 viewers',
      'Voice rooms',
      'Password & invite-only parties',
      'Moderation suite',
      'Custom branding',
    ],
    cta: 'Go Pro',
    featured: true,
  },
  {
    name: 'Team',
    price: '$49',
    period: '/mo',
    desc: 'For esports orgs and studios.',
    features: [
      'Unlimited viewers',
      'Analytics & audit logs',
      'RBAC & SSO',
      'API access',
      'Priority support',
    ],
    cta: 'Contact sales',
    featured: false,
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="relative px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple, scalable plans"
          subtitle="Start free. Upgrade when your community grows."
        />
        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {tiers.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.6 }}
              className={cn(
                'relative flex flex-col rounded-2xl p-7',
                t.featured ? 'gradient-border bg-white/[0.05]' : 'glass',
              )}
            >
              {t.featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-gradient px-3 py-1 text-xs font-semibold">
                  Most popular
                </span>
              )}
              <h3 className="text-lg font-semibold">{t.name}</h3>
              <p className="mt-1 text-sm text-white/50">{t.desc}</p>
              <div className="mt-5 flex items-end gap-1">
                <span className="text-4xl font-bold">{t.price}</span>
                <span className="mb-1 text-sm text-white/45">{t.period}</span>
              </div>
              <ul className="mt-6 flex-1 space-y-3">
                {t.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-white/70">
                    <Check className="h-4 w-4 shrink-0 text-primary-400" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                asChild
                variant={t.featured ? 'primary' : 'glass'}
                className="mt-8 w-full"
              >
                <Link href="/dashboard">{t.cta}</Link>
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
