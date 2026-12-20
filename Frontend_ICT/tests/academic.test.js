import test from 'node:test'
import assert from 'node:assert/strict'
import { weeklyProgress, status, updates, webLink } from '../src/services/academic.js'

test('counts weeks, ignoring duplicates, grades and final work', () => {
  assert.equal(
    weeklyProgress([
      { task: 'week-1' },
      { task: 'week-1', marks: 100 },
      { task: 'week-3' },
      { task: 'final' },
    ]),
    2
  )
})
test('handles locked, late and assessed records including zero marks', () => {
  const task = { dueAt: '2026-01-01' }
  assert.equal(status(task, null, Date.parse('2026-01-02')), 'Overdue')
  assert.equal(status(task, null, Date.parse('2025-12-31')), 'Due soon')
  assert.equal(status({ locked: true }, null), 'Upcoming')
  assert.equal(status(task, { marks: 0 }), 'Graded')
  assert.equal(status(task, { legacy: true }), 'Historical')
})
test('external resources only link to web URLs', () => {
  assert.equal(webLink('https://example.test'), 'https://example.test/')
  assert.equal(webLink('javascript:void(0)'), null)
  assert.equal(webLink('plain reading material'), null)
})
test('notifications use actual event dates and latest first', () => {
  const list = updates({
    student: { verifiedAt: '2026-01-01' },
    tasks: [{ key: 'week-1', title: 'Week 1' }],
    work: [{ task: 'week-1', createdAt: '2026-01-02', reviewedAt: '2026-01-03' }],
  })
  assert.equal(list.length, 3)
  assert.equal(list[0].path, '/grades')
})
