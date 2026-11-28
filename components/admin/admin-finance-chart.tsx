'use client'

import { useId, useMemo, useRef, useState } from 'react'
import { BarChart3, LineChart as LineChartIcon, TrendingDown, TrendingUp } from 'lucide-react'
import { areaPath, formatAxisPln, formatPln, monotonePath, niceRange, percentChange, sharePercent, splitSegments } from '@/lib/finance-chart-core'
import type { AdminStats, PlatformWalletSummary } from '@/lib/types'

type MetricId = 'gross' | 'commission' | 'teacher' | 'net'
type Mode = 'lines' | 'bars'

const METRICS: { id: MetricId; label: string; short: string; color: string }[] = [
  { id: 'gross', label: 'Obrót', short: 'Obrót', color: '#F4B400' },
  { id: 'commission', label: 'Prowizja Runbee', short: 'Prowizja', color: '#10B981' },
  { id: 'teacher', label: 'Dla nauczycieli', short: 'Nauczyciele', color: '#3B82F6' },
  { id: 'net', label: 'Przychód netto', short: 'Netto', color: '#8B5CF6' },
]

const W = 760
const H = 320
const PAD_L = 58
const PAD_R = 18
const PAD_T = 18
const PAD_B = 34
const PLOT_W = W - PAD_L - PAD_R
const PLOT_H = H - PAD_T - PAD_B

interface Props {
  revenueChart: AdminStats['revenueChart']
  revenueChange: number
  /** Podsumowanie Portfela platformy — źródło „Wyniku Runbee” (w tym podziału na miesiące). Null, dopóki się nie wczyta. */
  wallet?: PlatformWalletSummary | null
}

type Row = { month: string } & Record<MetricId, number | null>

/**
 * Wykres finansów platformy: obrót, prowizja, część nauczycieli i przychód netto z ostatnich 6 miesięcy.
 * Własny SVG (bez nowej biblioteki): gładkie krzywe z wypełnieniem albo słupki, podpowiedź
 * śledząca kursor, sterowanie strzałkami, kafelki z sumami, które jednocześnie włączają serie.
 *
 * „Przychód netto” = prowizja + opłata serwisowa − koszt przetwarzania płatności Stripe (to samo
 * pole `netPlatformRevenue`, które liczy serwer). Jeśli w danym miesiącu brakuje kosztu Stripe dla
 * którejś płatności, wartość netto jest nieznana (null) i wykres nie zgaduje — przerywa linię.
 */
export function AdminFinanceChart({ revenueChart, revenueChange, wallet = null }: Props) {
  const gradientBase = useId().replace(/[^a-zA-Z0-9]/g, '')
  const svgRef = useRef<SVGSVGElement>(null)
  const [mode, setMode] = useState<Mode>('lines')
  const [active, setActive] = useState<MetricId[]>(['gross', 'commission', 'net'])
  const [hovered, setHovered] = useState<number | null>(null)

  const monthlyNet = wallet?.monthlyNet
  const rows: Row[] = useMemo(
    () => revenueChart.map((entry, index) => ({
      month: entry.month,
      gross: Math.round(entry.amount),
      commission: Math.round(entry.platformFee ?? 0),
      teacher: Math.round(entry.teacherAmount ?? Math.max(0, entry.amount - (entry.platformFee ?? 0))),
      // Netto = „Wynik Runbee” z Portfela platformy (po wszystkich kosztach), nie lokalne przybliżenie.
      net: monthlyNet?.[index] ? Math.round(monthlyNet[index].netGrosze / 100) : null,
    })),
    [revenueChart, monthlyNet],
  )
  const count = rows.length
  const activeIndex = hovered ?? Math.max(count - 1, 0)
  const row = rows[activeIndex]
  const previousRow = activeIndex > 0 ? rows[activeIndex - 1] : undefined

  const selected = METRICS.filter((metric) => active.includes(metric.id))
  const selectedValues = rows.flatMap((r) => selected.map((metric) => r[metric.id])).filter((v): v is number => v !== null)
  const scale = niceRange(Math.min(...selectedValues, 0), Math.max(...selectedValues, 0))
  const hasData = rows.some((r) => (r.gross ?? 0) > 0 || (r.commission ?? 0) > 0 || (r.teacher ?? 0) > 0)

  const band = count > 0 ? PLOT_W / count : PLOT_W
  const xCenter = (index: number) => PAD_L + band * (index + 0.5)
  const span = Math.max(scale.max - scale.min, 1)
  const yFor = (value: number) => PAD_T + ((scale.max - value) / span) * PLOT_H
  const zeroY = yFor(0)

  const totals = useMemo(() => {
    const sum = (id: MetricId) => rows.reduce((acc, r) => acc + (r[id] ?? 0), 0)
    return {
      gross: sum('gross'),
      commission: sum('commission'),
      teacher: sum('teacher'),
      net: monthlyNet ? monthlyNet.reduce((acc, m) => acc + m.netGrosze, 0) / 100 : 0,
      netComplete: Boolean(wallet) && !wallet?.netPlatformRevenuePartial,
    }
  }, [rows, monthlyNet, wallet])

  const series = selected.map((metric) => {
    const items = rows.map((r, index) => ({ index, value: r[metric.id], x: xCenter(index), y: r[metric.id] === null ? 0 : yFor(r[metric.id] as number) }))
    const segments = splitSegments(items).map((segment) => {
      const line = monotonePath(segment)
      return { line, area: areaPath(line, segment, zeroY), points: segment }
    })
    return { metric, items, segments }
  })

  function toggle(id: MetricId) {
    setActive((prev) => (prev.includes(id) ? (prev.length === 1 ? prev : prev.filter((item) => item !== id)) : [...prev, id]))
  }

  function indexFromPointer(clientX: number): number {
    const svg = svgRef.current
    if (!svg || count === 0) return 0
    const rect = svg.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * W
    return Math.min(count - 1, Math.max(0, Math.floor((x - PAD_L) / band)))
  }

  function handleKey(event: React.KeyboardEvent<SVGSVGElement>) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setHovered(Math.max(0, (hovered ?? count - 1) - 1))
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      setHovered(Math.min(count - 1, (hovered ?? count - 1) + 1))
    } else if (event.key === 'Escape') {
      setHovered(null)
    }
  }

  const grossDelta = row ? percentChange(row.gross ?? 0, previousRow?.gross ?? undefined) : null
  const barGroupWidth = Math.min(band * 0.78, 84)
  const barWidth = selected.length > 0 ? barGroupWidth / selected.length : barGroupWidth
  const tooltipOnLeft = activeIndex >= count / 2

  const kpis = [
    { id: 'gross' as const, value: totals.gross, sub: `${revenueChange > 0 ? '+' : ''}${revenueChange}% m/m`, trend: revenueChange as number | null },
    { id: 'commission' as const, value: totals.commission, sub: `${sharePercent(totals.commission, totals.gross).toLocaleString('pl-PL')}% obrotu`, trend: null },
    { id: 'teacher' as const, value: totals.teacher, sub: `${sharePercent(totals.teacher, totals.gross).toLocaleString('pl-PL')}% obrotu`, trend: null },
    {
      id: 'net' as const,
      value: totals.net,
      sub: !wallet
        ? 'ładowanie wyniku Runbee…'
        : `Wynik Runbee łącznie: ${formatPln(wallet.netPlatformRevenueGrosze / 100)}${totals.netComplete ? '' : ' (częściowy)'}`,
      trend: null,
    },
  ]

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card lg:col-span-2">
      <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Finanse platformy</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Ostatnie 6 miesięcy · obrót, prowizja, nauczyciele i przychód netto</p>
        </div>
        <div className="inline-flex rounded-lg bg-muted p-1" role="group" aria-label="Typ wykresu">
          {([['lines', 'Linie', LineChartIcon], ['bars', 'Słupki', BarChart3]] as const).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              aria-pressed={mode === value}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                mode === value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Kafelki z sumami — jednocześnie przełączniki serii */}
      <div className="grid grid-cols-1 sm:grid-cols-2" style={{ gap: 12, padding: '16px 20px 0' }}>
        {kpis.map((kpi) => {
          const metric = METRICS.find((m) => m.id === kpi.id)!
          const on = active.includes(kpi.id)
          return (
            <button
              key={kpi.id}
              type="button"
              onClick={() => toggle(kpi.id)}
              aria-pressed={on}
              className="rounded-xl border text-left transition-all hover:-translate-y-0.5"
              style={{
                padding: '12px 14px',
                borderColor: on ? metric.color : 'var(--border)',
                background: on ? `${metric.color}14` : 'transparent',
                opacity: on ? 1 : 0.6,
              }}
            >
              <span className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                <span aria-hidden="true" className="rounded-full" style={{ width: 8, height: 8, background: metric.color }} />
                {metric.label} · 6 mies.
              </span>
              <span className="mt-1 block text-lg font-bold tabular-nums text-foreground">{formatPln(kpi.value)}</span>
              <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                {kpi.trend !== null && (kpi.trend >= 0
                  ? <TrendingUp className="h-3 w-3 text-success" aria-hidden="true" />
                  : <TrendingDown className="h-3 w-3 text-destructive" aria-hidden="true" />)}
                {kpi.sub}
              </span>
            </button>
          )
        })}
      </div>

      <div style={{ padding: '16px 20px 20px' }}>
        <div className="relative">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full touch-pan-y select-none"
            role="img"
            tabIndex={0}
            aria-label={`Wykres finansów za ostatnie ${count} miesięcy. Strzałkami wybierz miesiąc.`}
            onPointerMove={(event) => setHovered(indexFromPointer(event.clientX))}
            onPointerLeave={() => setHovered(null)}
            onKeyDown={handleKey}
            onBlur={() => setHovered(null)}
            style={{ outline: 'none' }}
          >
            <defs>
              {METRICS.map((metric) => (
                <linearGradient key={metric.id} id={`${gradientBase}-${metric.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={metric.color} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={metric.color} stopOpacity="0" />
                </linearGradient>
              ))}
            </defs>

            {/* Siatka i oś Y */}
            {scale.ticks.map((tick) => {
              const y = yFor(tick)
              return (
                <g key={tick}>
                  <line
                    x1={PAD_L}
                    x2={W - PAD_R}
                    y1={y}
                    y2={y}
                    stroke="var(--border)"
                    strokeWidth={tick === 0 ? 1.5 : 1}
                    strokeDasharray={tick === 0 ? undefined : '3 5'}
                    opacity={tick === 0 ? 1 : 0.8}
                  />
                  <text x={PAD_L - 10} y={y + 4} textAnchor="end" style={{ fill: 'var(--muted-foreground)', fontSize: 11 }}>
                    {formatAxisPln(tick)}
                  </text>
                </g>
              )
            })}

            {/* Podświetlenie wybranego miesiąca */}
            {count > 0 && (
              <rect x={PAD_L + band * activeIndex} y={PAD_T} width={band} height={PLOT_H} rx={8} style={{ fill: 'var(--muted)' }} opacity={hovered === null ? 0.35 : 0.7} />
            )}

            {/* Oś X */}
            {rows.map((r, index) => (
              <text
                key={`${r.month}-${index}`}
                x={xCenter(index)}
                y={H - 10}
                textAnchor="middle"
                style={{ fill: index === activeIndex ? 'var(--foreground)' : 'var(--muted-foreground)', fontSize: 12, fontWeight: index === activeIndex ? 600 : 400 }}
              >
                {r.month}
              </text>
            ))}

            {mode === 'lines' && series.map(({ metric, items, segments }, seriesIndex) => {
              const activeItem = items[activeIndex]
              return (
                <g key={`${metric.id}-lines`}>
                  {seriesIndex === 0 && segments.map((segment, i) => (
                    segment.area ? <path key={`area-${i}`} d={segment.area} fill={`url(#${gradientBase}-${metric.id})`} className="fin-area" /> : null
                  ))}
                  {segments.map((segment, i) => (
                    segment.points.length > 1 ? (
                      <path
                        key={`line-${i}`}
                        d={segment.line}
                        pathLength={1}
                        fill="none"
                        stroke={metric.color}
                        strokeWidth={3}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="fin-line"
                      />
                    ) : (
                      <circle key={`dot-${i}`} cx={segment.points[0].x} cy={segment.points[0].y} r={3.5} fill={metric.color} />
                    )
                  ))}
                  {activeItem && activeItem.value !== null && (
                    <>
                      <circle cx={activeItem.x} cy={activeItem.y} r={9} fill={metric.color} opacity={0.18} />
                      <circle cx={activeItem.x} cy={activeItem.y} r={4.5} style={{ fill: 'var(--card)' }} stroke={metric.color} strokeWidth={3} />
                    </>
                  )}
                </g>
              )
            })}

            {mode === 'bars' && rows.map((r, index) => (
              <g key={`bars-${r.month}-${index}`}>
                {selected.map((metric, i) => {
                  const value = r[metric.id]
                  if (value === null) return null
                  const top = Math.min(yFor(value), zeroY)
                  const height = Math.max(value !== 0 ? 3 : 0, Math.abs(yFor(value) - zeroY))
                  return (
                    <rect
                      key={metric.id}
                      x={xCenter(index) - barGroupWidth / 2 + i * barWidth + 1.5}
                      y={value >= 0 ? zeroY - height : top}
                      width={Math.max(barWidth - 3, 2)}
                      height={height}
                      rx={4}
                      fill={metric.color}
                      opacity={index === activeIndex ? 1 : 0.78}
                      className="fin-bar"
                      style={value < 0 ? { transformOrigin: '50% 0%' } : undefined}
                    />
                  )
                })}
              </g>
            ))}

            {/* Obszar reakcji na kursor */}
            <rect x={PAD_L} y={0} width={PLOT_W} height={H} fill="transparent" />
          </svg>

          {!hasData && (
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              style={{ paddingBottom: PAD_B }}
            >
              <p className="rounded-full border border-border bg-card px-4 py-2 text-xs text-muted-foreground">
                Brak opłaconych lekcji w ostatnich {count} miesiącach
              </p>
            </div>
          )}

          {/* Podpowiedź */}
          {hovered !== null && row && (
            <div
              className="pointer-events-none absolute rounded-xl border border-border bg-card shadow-lg"
              style={{
                top: 6,
                left: `${(xCenter(activeIndex) / W) * 100}%`,
                transform: tooltipOnLeft ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)',
                padding: '10px 12px',
                minWidth: 176,
                zIndex: 5,
              }}
              role="status"
            >
              <p className="text-xs font-semibold text-foreground">{row.month}</p>
              <ul className="mt-2 flex flex-col" style={{ gap: 6 }}>
                {METRICS.map((metric) => {
                  const value = row[metric.id]
                  return (
                    <li key={metric.id} className="flex items-center justify-between gap-4 text-[11px]">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span aria-hidden="true" className="rounded-full" style={{ width: 7, height: 7, background: metric.color, opacity: active.includes(metric.id) ? 1 : 0.35 }} />
                        {metric.short}
                      </span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {value === null ? 'ładowanie…' : formatPln(value)}
                      </span>
                    </li>
                  )
                })}
              </ul>
              {grossDelta !== null && (
                <p className="mt-2 border-t border-border pt-2 text-[11px] text-muted-foreground">
                  Obrót vs poprzedni miesiąc:{' '}
                  <span className={grossDelta >= 0 ? 'font-semibold text-success' : 'font-semibold text-destructive'}>
                    {grossDelta > 0 ? '+' : ''}{grossDelta.toLocaleString('pl-PL')}%
                  </span>
                </p>
              )}
            </div>
          )}
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Przychód netto to „Wynik Runbee” z panelu „Portfel platformy”, rozbity na miesiące: prowizja + opłata serwisowa − koszty Stripe
          (przetwarzanie płatności, zwroty, opłaty za wypłaty Connect i inne). Suma wszystkich miesięcy daje dokładnie ten wynik; wykres pokazuje
          ostatnie 6 miesięcy. Kafelki włączają i wyłączają serie; najedź na wykres albo użyj strzałek.
        </p>
      </div>
    </section>
  )
}
