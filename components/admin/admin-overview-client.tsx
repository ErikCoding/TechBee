'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Users, Wallet, Activity, UserPlus, TrendingUp, TrendingDown, GraduationCap, ArrowRight } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { getAdminStats } from '@/services/admin.service'
import { AdminPendingSummary } from '@/components/admin/admin-pending-summary'
import { AdminPlatformWallet } from '@/components/admin/admin-platform-wallet'
import { AdminRevenueLimitPanel } from '@/components/admin/admin-revenue-limit-panel'
import { AdminFinanceChart } from '@/components/admin/admin-finance-chart'
import type { AdminStats, PlatformWalletSummary } from '@/lib/types'

interface Props {
  initialStats: AdminStats
}

/**
 * Starts from server-rendered empty values (SSR has no signed-in admin
 * context to query Firestore with) and re-fetches real aggregate stats
 * once the admin is authenticated client-side.
 */
export function AdminOverviewClient({ initialStats }: Props) {
  const { user } = useAuth()
  const [stats, setStats] = useState(initialStats)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [walletSummary, setWalletSummary] = useState<PlatformWalletSummary | null>(null)

  useEffect(() => {
    if (!user || user.role !== 'admin') return
    let cancelled = false
    setStatsError(null)
    getAdminStats()
      .then((fresh) => {
        if (!cancelled) setStats(fresh)
      })
      .catch((err) => {
        if (!cancelled) setStatsError(err instanceof Error ? err.message : 'Nie udało się pobrać statystyk administratora.')
      })
    return () => {
      cancelled = true
    }
  }, [user])

  const maxRole = Math.max(...stats.usersByRole.map((r) => r.count), 1)

  const cards = [
    { icon: Users, label: 'Użytkownicy łącznie', value: stats.totalUsers.toLocaleString('pl-PL'), sub: `${stats.totalTeachers} nauczycieli · ${stats.totalStudents.toLocaleString('pl-PL')} uczniów` },
    {
      icon: Wallet,
      label: 'Obrót w miesiącu',
      value: `${stats.monthlyRevenue.toLocaleString('pl-PL')} zł`,
      sub: stats.monthlyNetRevenueComplete && typeof stats.monthlyNetRevenue === 'number'
        ? `Netto transakcji: ${stats.monthlyNetRevenue.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł`
        : `${stats.revenueChange > 0 ? '+' : ''}${stats.revenueChange}% vs poprzedni miesiąc`,
      trend: stats.revenueChange >= 0,
    },
    { icon: Activity, label: 'Aktywne lekcje dziś', value: stats.activeLessonsToday, sub: 'Na żywo w tej chwili' },
    { icon: UserPlus, label: 'Nowe rejestracje', value: stats.newSignupsThisWeek, sub: 'W tym tygodniu' },
  ]

  return (
    <div className="flex flex-col gap-6">
      {statsError && (
        <div className="rounded-2xl border border-destructive/25 bg-destructive/10 px-5 py-3 text-sm text-destructive">
          Nie udało się pobrać aktualnych statystyk administratora. Nie pokazujemy zer jako prawdziwych danych. {statsError}
        </div>
      )}

      {/* Analytics cards */}
      <div className={`grid grid-cols-1 divide-y divide-border overflow-hidden rounded-2xl border border-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4 ${statsError ? 'opacity-50' : ''}`}>
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="flex items-start gap-3 bg-card p-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent">
                <Icon className="h-4 w-4 text-bee-yellow-dark" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-xl font-bold text-foreground">{card.value}</p>
                  {'trend' in card && (
                    card.trend ? <TrendingUp className="h-3.5 w-3.5 shrink-0 text-success" /> : <TrendingDown className="h-3.5 w-3.5 shrink-0 text-destructive" />
                  )}
                </div>
                <p className="truncate text-xs font-medium text-foreground">{card.label}</p>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{card.sub}</p>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminPendingSummary />
        <Link
          href="/admin/teachers"
          className="flex items-center justify-between rounded-2xl border border-border bg-card p-6 transition-colors hover:bg-muted/40"
        >
          <div className="flex items-center gap-3">
            <GraduationCap className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-foreground">Zarządzaj giełdą nauczycieli</p>
              <p className="text-xs text-muted-foreground">Wszystkie profile, wyróżnienia i usuwanie</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </div>

      <AdminRevenueLimitPanel />

      <AdminPlatformWallet onSummary={setWalletSummary} />

      <div className="grid gap-6 lg:grid-cols-3">
        <AdminFinanceChart revenueChart={stats.revenueChart} revenueChange={stats.revenueChange} wallet={walletSummary} />

        <div className="flex flex-col gap-6">
        {/* Users by role */}
        <section className="overflow-hidden rounded-2xl border border-border">
          <div className="bg-muted/40 px-6 py-3.5">
            <h2 className="text-sm font-semibold text-foreground">Użytkownicy wg roli</h2>
          </div>
          <div className="flex flex-col gap-3 bg-card p-6">
            {stats.usersByRole.map((r) => (
              <div key={r.role}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{r.role}</span>
                  <span className="font-semibold text-foreground">{r.count.toLocaleString('pl-PL')}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${(r.count / maxRole) * 100}%`, background: r.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {stats.studentAgeBands && (() => {
          const total = stats.studentAgeBands.reduce((sum, row) => sum + row.count, 0)
          return (
            <section className="overflow-hidden rounded-2xl border border-border">
              <div className="bg-muted/40 px-6 py-3.5">
                <h2 className="text-sm font-semibold text-foreground">Uczniowie wg wieku</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Oświadczenie przy rejestracji, bez weryfikacji</p>
              </div>
              <div className="bg-card p-6">
                {/* Pasek skumulowany */}
                <div className="flex overflow-hidden rounded-full bg-muted" style={{ height: 10 }} role="img" aria-label="Podział uczniów wg przedziałów wieku">
                  {total > 0 && stats.studentAgeBands.map((row) => (
                    row.count > 0 ? <div key={row.band} style={{ width: `${(row.count / total) * 100}%`, background: row.color }} /> : null
                  ))}
                </div>
                <ul className="mt-5 flex flex-col" style={{ gap: 14 }}>
                  {stats.studentAgeBands.map((row) => (
                    <li key={row.band} className="flex items-center justify-between gap-3 text-xs">
                      <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                        <span aria-hidden="true" className="shrink-0 rounded-full" style={{ width: 8, height: 8, background: row.color }} />
                        <span className="truncate">{row.label}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-foreground">
                        {row.count.toLocaleString('pl-PL')}
                        <span className="ml-1.5 font-normal text-muted-foreground">{total > 0 ? `${Math.round((row.count / total) * 100)}%` : '—'}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )
        })()}
        </div>
      </div>
    </div>
  )
}
