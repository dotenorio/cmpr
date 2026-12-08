import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  hourlyRate, meetingRate, costAt, formatMoney, formatDuration, parsePositive, validateMeeting,
  meetingLink, readLink
} from '../src/cost.js'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

test('hourly rate divides the salary by the hours worked', () => {
  assert.equal(hourlyRate(5000, 200), 25)
})

test('meeting rate sums every participant', () => {
  assert.equal(meetingRate([5000, 3000], 200), 40)
  assert.equal(meetingRate([], 200), 0)
})

test('cost grows with the elapsed time', () => {
  assert.equal(costAt(40, HOUR), 40)
  assert.equal(costAt(40, 30 * MINUTE), 20)
  assert.equal(costAt(40, MINUTE).toFixed(4), '0.6667')
  assert.equal(costAt(40, -1000), 0)
})

test('one minute costs a sixtieth of the hourly rate, not the whole of it', () => {
  // The old code added the hourly rate every minute: 60 times too much.
  const rate = meetingRate([5000, 5000], 200)
  assert.equal(costAt(rate, MINUTE), rate / 60)
})

test('money is formatted in reais', () => {
  assert.equal(formatMoney(1234.5), 'R$ 1.234,50')
  assert.equal(formatMoney(0), 'R$ 0,00')
})

test('duration is spelled out in Portuguese', () => {
  assert.equal(formatDuration(0), '0 segundos')
  assert.equal(formatDuration(1000), '1 segundo')
  assert.equal(formatDuration(59 * 1000), '59 segundos')
  assert.equal(formatDuration(MINUTE), '1 minuto')
  assert.equal(formatDuration(45 * MINUTE + 30 * 1000), '45 minutos')
  assert.equal(formatDuration(HOUR), '1 hora')
  assert.equal(formatDuration(2 * HOUR + MINUTE), '2 horas e 1 minuto')
})

test('parsePositive accepts only positive numbers', () => {
  assert.equal(parsePositive('5000'), 5000)
  assert.equal(parsePositive('1234.56'), 1234.56)
  for (const value of ['', ' ', '0', '-10', 'abc', undefined]) {
    assert.equal(parsePositive(value), null, String(value))
  }
})

test('salaries mode needs two valid salaries', () => {
  assert.deepEqual(
    validateMeeting({ hoursPerMonth: '200', mode: 'salaries', salaries: ['5000', '', '3000'] }),
    { salaries: [5000, 3000] }
  )
  assert.ok(validateMeeting({ hoursPerMonth: '200', mode: 'salaries', salaries: ['5000', ''] }).error)
})

test('average mode multiplies the average by the participants', () => {
  assert.deepEqual(
    validateMeeting({ hoursPerMonth: '160', mode: 'average', average: '4000', participants: '3' }),
    { salaries: [4000, 4000, 4000] }
  )
  assert.ok(validateMeeting({ hoursPerMonth: '160', mode: 'average', average: '4000', participants: '1' }).error)
  assert.ok(validateMeeting({ hoursPerMonth: '160', mode: 'average', average: '', participants: '3' }).error)
})

test('hours per month are required', () => {
  assert.ok(validateMeeting({ hoursPerMonth: '', mode: 'salaries', salaries: ['1', '2'] }).error)
})

test('a meeting link carries the average, never each salary', () => {
  const link = meetingLink('https://example.com/cmpr/?old=1#x', {
    salaries: [5000, 3000, 1621], hoursPerMonth: 200, durationMinutes: 45
  })
  assert.equal(link, 'https://example.com/cmpr/?media=3207&pessoas=3&horas=200&duracao=45')
  assert.ok(!link.includes('5000'))
})

test('the link gives the same cost as the salaries', () => {
  const salaries = [5000, 3000, 1621]
  const values = readLink(new URL(meetingLink('https://x.dev/', { salaries, hoursPerMonth: 200 })).search)
  const fromLink = validateMeeting({
    hoursPerMonth: String(values.hoursPerMonth),
    mode: values.mode,
    average: String(values.average),
    participants: String(values.participants)
  })
  assert.equal(meetingRate(fromLink.salaries, 200).toFixed(2), meetingRate(salaries, 200).toFixed(2))
})

test('reading a link keeps only valid values', () => {
  assert.deepEqual(readLink('?media=4000&pessoas=5&horas=200&duracao=30'), {
    mode: 'average', average: 4000, participants: 5, hoursPerMonth: 200, durationMinutes: 30
  })
  assert.deepEqual(readLink('?salarios=5000,3000.5,abc&horas=0'), {
    mode: 'salaries', salaries: [5000, 3000.5]
  })
  assert.deepEqual(readLink('?media=-1&pessoas=1&duracao=x'), {})
  assert.deepEqual(readLink(''), {})
})
