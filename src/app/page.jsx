import Link from 'next/link';
import {
  ShieldCheck,
  UserCheck,
  Clapperboard,
  Wallet,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

export default function PortalLauncherPage() {
  const portals = [
    {
      href: '/admin',
      title: '1. Super Admin Panel',
      badge: 'DigiTweets Super Admin',
      description:
        'Manage Client Projects, approve new Influencers with Client Pricing, configure 25-day Buffer Settings, filter & share Creator Pools, and track net profit.',
      icon: ShieldCheck,
      accent: 'from-slate-900 to-indigo-950 text-white border-slate-800',
      badgeClass: 'bg-lime-400 text-slate-950',
      cta: 'Open Admin Panel',
    },
    {
      href: '/client',
      title: '2. Client Panel',
      badge: 'Brand Login Portal',
      description:
        'Dedicated login portal for clients (e.g., Sathya). View Event Spend, Reach, Posted & Ongoing Reels, Click & View videos, and approve or select influencers.',
      icon: UserCheck,
      accent: 'from-white to-indigo-50/70 text-slate-900 border-indigo-200',
      badgeClass: 'bg-indigo-600 text-white',
      cta: 'Open Client Panel',
    },
    {
      href: '/influencer',
      title: '3. Influencer Panel',
      badge: 'Creator Dashboard & Form',
      description:
        'Creators register via public link or log in with their @handle / phone to see assigned campaigns, submit Instagram Reel URLs, and view payment proof receipts.',
      icon: Clapperboard,
      accent: 'from-white to-emerald-50/70 text-slate-900 border-emerald-200',
      badgeClass: 'bg-emerald-600 text-white',
      cta: 'Open Influencer Panel',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <img
            src="/digitweets-logo.png"
            alt="DigiTweets — Make Your Brand Tweet Big"
            className="h-10 w-auto object-contain"
          />
          <Link
            href="/accounts"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition"
          >
            <Wallet className="w-4 h-4 text-indigo-600" />
            Accounts & Payouts (/accounts)
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-12 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-extrabold uppercase tracking-wider">
            DigiTweets Next.js ERP
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Choose Your Workspace Panel
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Admin, Client, and Influencer panels each run on their own dedicated page and share live data through Next.js REST APIs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {portals.map((p) => {
            const Icon = p.icon;
            const isDark = p.href === '/admin';
            return (
              <Link
                key={p.href}
                href={p.href}
                className={`rounded-2xl border p-6 shadow-xs hover:shadow-lg transition flex flex-col justify-between gap-6 bg-gradient-to-br ${p.accent}`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${p.badgeClass}`}
                    >
                      {p.badge}
                    </span>
                    <Icon
                      className={`w-6 h-6 ${isDark ? 'text-lime-400' : 'text-slate-700'}`}
                    />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold">{p.title}</h2>
                    <p
                      className={`text-sm mt-2 leading-relaxed ${
                        isDark ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {p.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-current/10">
                  <span className="text-xs font-mono opacity-75">{p.href}</span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
                    {p.cta}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div>
            <p className="font-bold text-slate-900 text-sm">
              Direct Shareable Links for Teams & Creators
            </p>
            <p className="mt-0.5">
              Influencer Registration Link: <code className="bg-slate-100 px-1.5 py-0.5 rounded">/influencer?tab=register</code> • Client Portal: <code className="bg-slate-100 px-1.5 py-0.5 rounded">/client</code> • Accounts: <code className="bg-slate-100 px-1.5 py-0.5 rounded">/accounts</code>
            </p>
          </div>
          <Link
            href="/influencer?tab=register"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700"
          >
            Open Registration Form
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </main>
    </div>
  );
}
