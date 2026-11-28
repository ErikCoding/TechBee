'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CalendarClock, Check, CheckCircle2, Loader2, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { bookingCtaLabel } from '@/lib/booking-wizard-core'
import { useAuth } from '@/lib/auth-context'
import { isFirebaseConfigured } from '@/lib/firebase'
import { dashboardPathForRole } from '@/lib/utils'
import { FREE_CANCELLATION_HOURS, RESCHEDULE_CUTOFF_HOURS } from '@/lib/cancellation-policy-core'
import { WITHDRAWAL_CONSENT_LABEL, WITHDRAWAL_CONSENT_TITLE } from '@/lib/withdrawal-consent'
import { useBookingFlow } from './booking-flow-provider'
import { PriceBreakdown, Section, StepHeader, StepSkeleton, useStepGuard } from './booking-ui'

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold text-foreground">{value}</dd>
    </div>
  )
}

export function StepPodsumowanie() {
  const router = useRouter()
  const { user } = useAuth()
  const flow = useBookingFlow()
  const allowed = useStepGuard(3)

  if (flow.completed) {
    const { teacher, bookingFor, completed, selectedDay, selections: s } = flow
    return (
      <div className="rounded-2xl border border-success/30 bg-success-surface p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success-on-surface" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-semibold text-foreground">Prośba o rezerwację wysłana!</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {completed.count > 1 ? `${completed.count} lekcje co tydzień od ` : ''}{selectedDay?.dayLabel} o {s.slot} z {teacher.name} · {flow.selectedSubject.name}
          {bookingFor ? ` · dla ${bookingFor.name}` : ''}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">Lekcja pojawi się w panelu, gdy {teacher.name} potwierdzi termin.</p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button onClick={() => router.push(dashboardPathForRole(user?.role))} className="font-semibold">Przejdź do panelu</Button>
          <Link href={`/teacher/${teacher.id}`}><Button variant="outline">Wróć do profilu nauczyciela</Button></Link>
        </div>
      </div>
    )
  }

  if (!allowed) return <StepSkeleton />

  const { selections: s, teacher, selectedSubject, selectedDay, bookingDuration, summaryKind, matchingPackage, recurringCount, singlePayment, packagePayment } = flow
  const isPackageBuy = summaryKind === 'package_only' || summaryKind === 'package_and_book'
  const kindLabel = s.lessonKind === 'trial' ? 'Lekcja próbna' : 'Lekcja standardowa'
  const purchaseLabel = summaryKind === 'existing_package' ? 'Lekcja z posiadanego pakietu'
    : summaryKind === 'package_only' ? `Pakiet ${s.packageSize} lekcji (bez terminu)`
    : summaryKind === 'package_and_book' ? `Pakiet ${s.packageSize} lekcji + pierwsza lekcja`
    : 'Pojedyncza lekcja'
  const cta = isFirebaseConfigured ? bookingCtaLabel(summaryKind) : 'Wyślij prośbę o rezerwację'
  const needsConsent = isFirebaseConfigured && summaryKind !== 'existing_package'
  const canSubmit = Boolean(user) && !flow.submitting && flow.stepValid(1) && flow.stepValid(2) && (!needsConsent || flow.withdrawalConsent)

  return (
    <div>
      <StepHeader title="Podsumowanie" description="Sprawdź szczegóły. Płatność lub rezerwacja rozpocznie się dopiero po kliknięciu przycisku po prawej." />

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-stretch">
        <div className="flex flex-col gap-5">
          <Section title="Szczegóły rezerwacji">
            <dl className="divide-y divide-border">
              <Row label="Nauczyciel" value={teacher.name} />
              <Row label="Przedmiot" value={selectedSubject.name} />
              <Row label="Lekcja" value={`${kindLabel} · ${bookingDuration} min`} />
              <Row
                label="Termin"
                value={summaryKind === 'package_only' ? 'Brak — terminy wybierzesz później' : `${selectedDay?.dayLabel} · ${s.slot}${recurringCount > 1 ? ` (+${recurringCount - 1} co tydzień)` : ''}`}
              />
              {summaryKind !== 'package_only' && s.topic.trim() ? <Row label="Temat" value={s.topic.trim()} /> : null}
              <Row label="Sposób płatności" value={purchaseLabel} />
            </dl>
          </Section>
          {summaryKind !== 'package_only' && (
            // Informacja o zasadach odwołania — celowo poza polem zgody, żeby oświadczenie o utracie prawa odstąpienia pozostało jednoznaczne.
            <Section className="flex flex-1 flex-col justify-between sm:p-4">
              <div className="grid sm:grid-cols-2" style={{ gap: 10 }}>
                <div className="flex items-start rounded-xl bg-muted/40" style={{ gap: 10, padding: '10px 12px' }}>
                  <span className="flex shrink-0 items-center justify-center rounded-lg bg-accent" style={{ width: 28, height: 28 }}>
                    <Undo2 aria-hidden="true" className="text-bee-yellow-dark" style={{ width: 15, height: 15 }} />
                  </span>
                  <p className="text-xs leading-snug text-muted-foreground">
                    <span className="block text-sm font-semibold text-foreground">Odwołanie do {FREE_CANCELLATION_HOURS} h przed</span>
                    <span className="block" style={{ marginTop: 2 }}>Pełny zwrot, później za zgodą nauczyciela.</span>
                  </p>
                </div>
                <div className="flex items-start rounded-xl bg-muted/40" style={{ gap: 10, padding: '10px 12px' }}>
                  <span className="flex shrink-0 items-center justify-center rounded-lg bg-accent" style={{ width: 28, height: 28 }}>
                    <CalendarClock aria-hidden="true" className="text-bee-yellow-dark" style={{ width: 15, height: 15 }} />
                  </span>
                  <p className="text-xs leading-snug text-muted-foreground">
                    <span className="block text-sm font-semibold text-foreground">Zmiana terminu do {RESCHEDULE_CUTOFF_HOURS} h przed</span>
                    <span className="block" style={{ marginTop: 2 }}>Nowy termin potwierdza druga strona.</span>
                  </p>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground" style={{ marginTop: 10 }}>
                Gdy to nauczyciel odwoła lekcję, zawsze zwracamy całą kwotę.{' '}
                <Link href="/terms#odwolanie" target="_blank" className="underline underline-offset-2 hover:text-foreground">Zasady w Regulaminie</Link>
              </p>
            </Section>
          )}
        </div>

        <aside className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-foreground">Cena</h3>
          {summaryKind === 'existing_package' && matchingPackage ? (
            <div className="rounded-xl border border-primary/30 bg-primary/10 p-4">
              <p className="text-xl font-bold text-foreground">Z pakietu</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Bez płatności Stripe i bez nowej opłaty serwisowej. Po rezerwacji zostanie {matchingPackage.remainingCredits - recurringCount}/{matchingPackage.packageSize} lekcji ({recurringCount} zarezerwowane).
              </p>
            </div>
          ) : (
            <PriceBreakdown payment={isPackageBuy ? packagePayment : singlePayment} subtotalLabel={isPackageBuy ? `Pakiet ${s.packageSize} lekcji` : 'Cena lekcji'} />
          )}
          {isPackageBuy && (
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              {summaryKind === 'package_only'
                ? `Kupujesz sam pakiet — żaden termin nie jest rezerwowany. Pakiet pojawi się w panelu z pełną pulą ${s.packageSize}/${s.packageSize} lekcji.`
                : `Termin zostanie zarezerwowany tylko, jeśli nadal będzie wolny, a ${teacher.name} musi go zaakceptować. W przeciwnym razie zachowasz pełne ${s.packageSize}/${s.packageSize} lekcji.`}
            </p>
          )}
          {needsConsent && (
            <label
              htmlFor="withdrawal-consent"
              className="flex cursor-pointer items-start rounded-xl border transition-colors"
              style={{
                marginTop: 20,
                padding: 16,
                gap: 14,
                borderColor: flow.withdrawalConsent ? 'var(--primary)' : 'var(--border)',
                background: flow.withdrawalConsent ? 'color-mix(in srgb, var(--primary) 8%, transparent)' : 'transparent',
                opacity: flow.submitting ? 0.7 : 1,
                pointerEvents: flow.submitting ? 'none' : 'auto',
              }}
            >
              <input
                id="withdrawal-consent"
                type="checkbox"
                checked={flow.withdrawalConsent}
                onChange={(e) => flow.setWithdrawalConsent(e.target.checked)}
                disabled={flow.submitting}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="flex shrink-0 items-center justify-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring/60"
                style={{
                  width: 22,
                  height: 22,
                  marginTop: 1,
                  borderColor: flow.withdrawalConsent ? 'var(--primary)' : 'var(--muted-foreground)',
                  background: flow.withdrawalConsent ? 'var(--primary)' : 'transparent',
                  color: 'var(--primary-foreground)',
                }}
              >
                {flow.withdrawalConsent && <Check style={{ width: 14, height: 14 }} strokeWidth={3.5} />}
              </span>
              <span className="min-w-0" style={{ display: 'block' }}>
                <span className="block text-sm font-semibold text-foreground">{WITHDRAWAL_CONSENT_TITLE}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground" style={{ marginTop: 6 }}>
                  {WITHDRAWAL_CONSENT_LABEL}{' '}
                  <Link href="/terms#odstapienie" target="_blank" className="whitespace-nowrap underline underline-offset-2 hover:text-foreground">Szczegóły w Regulaminie</Link>
                </span>
              </span>
            </label>
          )}
          <Button type="button" onClick={() => void flow.confirm()} disabled={!canSubmit} className="mt-5 h-11 w-full font-semibold">
            {flow.submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {cta}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            {needsConsent && !flow.withdrawalConsent ? 'Zaznacz zgodę powyżej, aby przejść do płatności.' : 'Nic nie zostanie pobrane przed kliknięciem.'}
          </p>
        </aside>
      </div>

      <div className="mt-5">
        <Button type="button" variant="outline" onClick={() => router.push(flow.stepHref(2))} disabled={flow.submitting} className="h-11 w-full px-5 font-semibold sm:w-auto">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Wstecz
        </Button>
      </div>
    </div>
  )
}
