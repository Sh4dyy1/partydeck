import Link from 'next/link';
import type { Metadata } from 'next';
import { AnimatedBackground } from '@/components/landing/animated-background';

export const metadata: Metadata = { title: 'Sign in' };

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

const providers = [
  { name: 'Twitch', href: `${API}/auth/twitch`, color: 'from-[#9146ff] to-[#7d2fff]' },
  { name: 'Discord', href: `${API}/auth/discord`, color: 'from-[#5865f2] to-[#4453e0]' },
  { name: 'Google', href: `${API}/auth/google`, color: 'from-[#ea4335] to-[#c5382b]' },
];

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center px-6">
      <AnimatedBackground />
      <div className="glass w-full max-w-md rounded-2xl p-8">
        <Link href="/" className="mb-2 inline-block text-sm text-white/50 hover:text-white">
          ← Back
        </Link>
        <h1 className="text-2xl font-bold">
          Welcome to Party<span className="text-gradient">Deck</span>
        </h1>
        <p className="mt-2 text-sm text-white/50">
          Sign in to create parties, chat and sync with your team.
        </p>

        <div className="mt-8 space-y-3">
          {providers.map((p) => (
            <a
              key={p.name}
              href={p.href}
              className={`flex h-12 items-center justify-center rounded-full bg-gradient-to-r ${p.color} font-semibold text-white transition-transform hover:scale-[1.02] active:scale-[0.98]`}
            >
              Continue with {p.name}
            </a>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-white/35">
          By continuing you agree to our Terms and Privacy Policy.
        </p>
      </div>
    </main>
  );
}
