import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Bell,
  Compass,
  Home,
  History,
  Settings,
  Users,
  Shield,
  BarChart3,
  Plus,
  Search,
} from 'lucide-react';
import { AnimatedBackground } from '@/components/landing/animated-background';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Dashboard' };

const nav = [
  { icon: Home, label: 'Home', active: true },
  { icon: Users, label: 'My Parties' },
  { icon: Compass, label: 'Discover' },
  { icon: History, label: 'History' },
  { icon: Bell, label: 'Notifications' },
  { icon: Users, label: 'Friends' },
  { icon: BarChart3, label: 'Analytics' },
  { icon: Settings, label: 'Settings' },
  { icon: Shield, label: 'Admin' },
];

// Sample data — replace with React Query calls to `${API}/parties`.
const parties = [
  { code: 'DEMO01', name: 'IEM Cologne Grand Final', game: 'Counter-Strike 2', viewers: 84 },
  { code: 'VALO22', name: 'VCT Champions Review', game: 'VALORANT', viewers: 41 },
  { code: 'LOLW03', name: 'Worlds Finals Watch', game: 'League of Legends', viewers: 210 },
];

export default function DashboardPage() {
  return (
    <div className="relative min-h-screen">
      <AnimatedBackground />
      <div className="flex">
        {/* Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/5 p-4 md:flex">
          <Link href="/" className="mb-8 flex items-center gap-2.5 px-2 pt-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-glow">
              <Home className="h-4 w-4 text-white" />
            </span>
            <span className="text-lg font-bold">
              Party<span className="text-gradient">Deck</span>
            </span>
          </Link>
          <nav className="flex-1 space-y-1">
            {nav.map((n) => (
              <a
                key={n.label}
                href="#"
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  n.active ? 'bg-white/[0.06] text-white' : 'text-white/55 hover:bg-white/5 hover:text-white'
                }`}
              >
                <n.icon className="h-4 w-4" />
                {n.label}
              </a>
            ))}
          </nav>
        </aside>

        {/* Main */}
        <div className="flex-1">
          {/* Topbar */}
          <header className="sticky top-0 z-40 flex items-center gap-4 border-b border-white/5 bg-canvas/60 px-6 py-4 backdrop-blur-xl">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                placeholder="Search parties, games, friends…"
                className="h-10 w-full rounded-full border border-white/10 bg-white/5 pl-10 pr-4 text-sm outline-none placeholder:text-white/35 focus:border-primary/50"
              />
            </div>
            <Button size="sm">
              <Plus className="h-4 w-4" />
              New Party
            </Button>
          </header>

          {/* Content */}
          <div className="p-6">
            <h1 className="text-2xl font-bold">Good to see you 👋</h1>
            <p className="mt-1 text-white/50">Jump back into a party or discover something new.</p>

            <h2 className="mt-8 mb-4 text-sm font-semibold uppercase tracking-widest text-white/40">
              Trending now
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {parties.map((p) => (
                <div key={p.code} className="glass group overflow-hidden rounded-2xl">
                  <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-primary/15 via-secondary/10 to-accent/15">
                    <span className="rounded-full bg-red-500/90 px-2 py-0.5 text-xs font-semibold">
                      ● LIVE
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="truncate font-semibold">{p.name}</h3>
                    <p className="text-xs text-white/45">{p.game}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-white/50">{p.viewers} watching</span>
                      <Button asChild size="sm" variant="glass">
                        <Link href={`/party/${p.code}`}>Join</Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
