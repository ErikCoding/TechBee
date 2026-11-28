// Czysta logika wykresu finansów w panelu admina (bez Reacta), żeby dało się ją testować.

export type Point = { x: number; y: number }

const round = (value: number) => Math.round(value * 100) / 100

/** "Ładna" skala osi Y: zaokrągla maksimum w górę do wygodnego kroku (1, 2, 2.5, 5 × 10^n). */
export function niceScale(maxValue: number, targetIntervals = 4): { max: number; step: number; ticks: number[] } {
  if (!Number.isFinite(maxValue) || maxValue <= 0) return { max: 1000, step: 250, ticks: [0, 250, 500, 750, 1000] }
  const raw = maxValue / targetIntervals
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const normalized = raw / magnitude
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10
  const step = factor * magnitude
  const max = step * Math.ceil(maxValue / step - 1e-9)
  const ticks: number[] = []
  for (let value = 0; value <= max + step / 2; value += step) ticks.push(round(value))
  return { max: round(max), step: round(step), ticks }
}

/** Skala osi Y dopuszczająca wartości ujemne (np. przychód netto po kosztach niższy od zera). */
export function niceRange(minValue: number, maxValue: number, targetIntervals = 4): { min: number; max: number; step: number; ticks: number[] } {
  if (!Number.isFinite(minValue) || minValue >= 0) {
    const scale = niceScale(maxValue, targetIntervals)
    return { min: 0, max: scale.max, step: scale.step, ticks: scale.ticks }
  }
  const high = Number.isFinite(maxValue) ? Math.max(maxValue, 0) : 0
  const { step } = niceScale(high - minValue, targetIntervals)
  const min = round(step * Math.floor(minValue / step + 1e-9))
  const max = round(Math.max(step * Math.ceil(high / step - 1e-9), step))
  const ticks: number[] = []
  for (let value = min; value <= max + step / 2; value += step) ticks.push(round(value))
  return { min, max, step, ticks }
}

/** Dzieli serię na ciągłe odcinki — brakujące wartości (null) przerywają linię zamiast ją zerować. */
export function splitSegments<T extends { value: number | null }>(items: T[]): T[][] {
  const segments: T[][] = []
  let current: T[] = []
  for (const item of items) {
    if (item.value === null) {
      if (current.length) segments.push(current)
      current = []
    } else current.push(item)
  }
  if (current.length) segments.push(current)
  return segments
}

/**
 * Gładka krzywa przechodząca przez punkty (monotoniczna interpolacja sześcienna).
 * W odróżnieniu od zwykłego Catmull-Roma nie "przestrzeliwuje" — krzywa nie schodzi poniżej zera
 * między miesiącami o wartościach 0 i dodatnich.
 */
export function monotonePath(points: Point[]): string {
  const n = points.length
  if (n === 0) return ''
  if (n === 1) return `M ${round(points[0].x)} ${round(points[0].y)}`
  const dx: number[] = []
  const slope: number[] = []
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1].x - points[i].x)
    slope.push(dx[i] === 0 ? 0 : (points[i + 1].y - points[i].y) / dx[i])
  }
  const tangent: number[] = new Array(n).fill(0)
  tangent[0] = slope[0]
  tangent[n - 1] = slope[n - 2]
  for (let i = 1; i < n - 1; i++) {
    tangent[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2
  }
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0
      tangent[i + 1] = 0
      continue
    }
    const a = tangent[i] / slope[i]
    const b = tangent[i + 1] / slope[i]
    const sum = a * a + b * b
    if (sum > 9) {
      const t = 3 / Math.sqrt(sum)
      tangent[i] = t * a * slope[i]
      tangent[i + 1] = t * b * slope[i]
    }
  }
  let path = `M ${round(points[0].x)} ${round(points[0].y)}`
  for (let i = 0; i < n - 1; i++) {
    const third = dx[i] / 3
    path += ` C ${round(points[i].x + third)} ${round(points[i].y + tangent[i] * third)}, ${round(points[i + 1].x - third)} ${round(points[i + 1].y - tangent[i + 1] * third)}, ${round(points[i + 1].x)} ${round(points[i + 1].y)}`
  }
  return path
}

/** Zamyka krzywą do osi X, żeby dało się wypełnić obszar pod linią. */
export function areaPath(linePath: string, points: Point[], baselineY: number): string {
  if (points.length < 2) return ''
  return `${linePath} L ${round(points[points.length - 1].x)} ${round(baselineY)} L ${round(points[0].x)} ${round(baselineY)} Z`
}

/** 1 234 zł */
export function formatPln(value: number): string {
  return `${Math.round(value).toLocaleString('pl-PL')} zł`
}

/** Skrót do osi: 0, 500, 1,2 tys., 3 tys. */
export function formatAxisPln(value: number): string {
  if (value === 0) return '0'
  if (Math.abs(value) >= 1000) return `${(value / 1000).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} tys.`
  return Math.round(value).toLocaleString('pl-PL')
}

/** Zmiana procentowa względem poprzedniego okresu; null, gdy nie ma z czym porównać (poprzednio 0). */
export function percentChange(current: number, previous: number | undefined): number | null {
  if (previous === undefined || previous <= 0) return null
  return Math.round(((current - previous) / previous) * 1000) / 10
}

/** Udział części w całości w %, z jednym miejscem po przecinku; 0 gdy całość = 0. */
export function sharePercent(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0
}
