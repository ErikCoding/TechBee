import assert from 'node:assert/strict'
import test from 'node:test'
import { areaPath, formatAxisPln, monotonePath, niceScale, percentChange, sharePercent } from '../lib/finance-chart-core.ts'

test('niceScale rounds the maximum up to a readable step', () => {
  assert.deepEqual(niceScale(0).ticks, [0, 250, 500, 750, 1000])
  const s = niceScale(3720)
  assert.equal(s.max, 4000)
  assert.equal(s.step, 1000)
  assert.deepEqual(s.ticks, [0, 1000, 2000, 3000, 4000])
  const small = niceScale(87)
  assert.ok(small.max >= 87 && small.ticks[0] === 0 && small.ticks.at(-1) === small.max)
})

test('monotonePath never overshoots below the lowest point', () => {
  const pts = [{ x: 0, y: 100 }, { x: 10, y: 100 }, { x: 20, y: 10 }, { x: 30, y: 10 }]
  const path = monotonePath(pts)
  const ys = [...path.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => Number(m[2]))
  assert.ok(ys.every((y) => y >= 10 - 1e-6 && y <= 100 + 1e-6))
  assert.equal(monotonePath([]), '')
  assert.equal(monotonePath([{ x: 1, y: 2 }]), 'M 1 2')
  assert.match(areaPath(path, pts, 120), /Z$/)
})

test('formatting and ratios', () => {
  assert.equal(formatAxisPln(0), '0')
  assert.equal(percentChange(150, 100), 50)
  assert.equal(percentChange(50, 0), null)
  assert.equal(percentChange(50, undefined), null)
  assert.equal(sharePercent(15, 100), 15)
  assert.equal(sharePercent(1, 0), 0)
})

import { niceRange, splitSegments } from '../lib/finance-chart-core.ts'

test('niceRange keeps zero on the axis and covers negative values', () => {
  const positive = niceRange(0, 3720)
  assert.equal(positive.min, 0)
  assert.equal(positive.max, 4000)
  const negative = niceRange(-130, 900)
  assert.ok(negative.min <= -130 && negative.max >= 900)
  assert.ok(negative.ticks.includes(0))
})

test('splitSegments breaks the line at missing values', () => {
  const items = [{ value: 1 }, { value: 2 }, { value: null }, { value: 3 }]
  assert.deepEqual(splitSegments(items).map((s) => s.length), [2, 1])
  assert.deepEqual(splitSegments([{ value: null }]), [])
})
