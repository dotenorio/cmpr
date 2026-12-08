// Meeting cost math. Pure functions, shared by the page and the tests.

const HOUR_MS = 60 * 60 * 1000

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

// Cost of one person per hour of work.
export function hourlyRate (monthlySalary, hoursPerMonth) {
  return monthlySalary / hoursPerMonth
}

// Cost of the whole meeting per hour: the sum of every participant's rate.
export function meetingRate (salaries, hoursPerMonth) {
  return salaries.reduce((total, salary) => total + hourlyRate(salary, hoursPerMonth), 0)
}

// Cost after elapsedMs milliseconds at ratePerHour.
export function costAt (ratePerHour, elapsedMs) {
  return ratePerHour * Math.max(0, elapsedMs) / HOUR_MS
}

export function formatMoney (value) {
  // Intl puts a non-breaking space after "R$"; a plain one copies better.
  return money.format(value).replace(/\u00a0/g, ' ')
}

function plural (count, one, many) {
  return `${count} ${count === 1 ? one : many}`
}

export function formatDuration (elapsedMs) {
  const totalSeconds = Math.floor(Math.max(0, elapsedMs) / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor(totalSeconds / 60) % 60
  const seconds = totalSeconds % 60

  if (hours > 0) {
    return minutes > 0
      ? `${plural(hours, 'hora', 'horas')} e ${plural(minutes, 'minuto', 'minutos')}`
      : plural(hours, 'hora', 'horas')
  }
  if (minutes > 0) return plural(minutes, 'minuto', 'minutos')
  return plural(seconds, 'segundo', 'segundos')
}

// Reads a positive number typed in a form field; returns null otherwise.
export function parsePositive (value) {
  if (typeof value !== 'string' || value.trim() === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

// Checks the form data and returns { salaries } or { error }.
// mode is 'salaries' (one salary per participant) or 'average' (an average
// salary times the number of participants).
export function validateMeeting ({ hoursPerMonth, mode, salaries = [], average, participants }) {
  if (!parsePositive(hoursPerMonth)) {
    return { error: 'Informe quantas horas os participantes trabalham por mês.' }
  }

  if (mode === 'average') {
    const salary = parsePositive(average)
    const count = Number(participants)
    if (!salary) return { error: 'Informe a média salarial dos participantes.' }
    if (!Number.isInteger(count) || count < 2) {
      return { error: 'Uma reunião precisa de pelo menos 2 participantes.' }
    }
    return { salaries: Array(count).fill(salary) }
  }

  const valid = salaries.map(parsePositive).filter(Boolean)
  if (valid.length < 2) {
    return { error: 'Informe o salário de pelo menos 2 participantes.' }
  }
  return { salaries: valid }
}

// Links: a meeting can be shared as a URL, e.g. to paste in a calendar event.
// The link carries only the average salary and the number of people (never
// each person's salary), which gives exactly the same cost.
//   ?media=4000&pessoas=5&horas=200&duracao=60
// Hand-written links may also list salaries: ?salarios=5000,3000

export const DEFAULT_DURATION = 60

export function meetingLink (baseUrl, { salaries, hoursPerMonth, durationMinutes }) {
  const url = new URL(baseUrl)
  url.search = ''
  url.hash = ''
  const average = salaries.reduce((total, salary) => total + salary, 0) / salaries.length
  url.searchParams.set('media', String(Math.round(average * 100) / 100))
  url.searchParams.set('pessoas', String(salaries.length))
  url.searchParams.set('horas', String(hoursPerMonth))
  if (durationMinutes) url.searchParams.set('duracao', String(durationMinutes))
  return url.toString()
}

// Reads a link's parameters into form values; fields that are missing or
// invalid are left out, so the form keeps its defaults for them.
export function readLink (search) {
  const params = new URLSearchParams(search)
  const values = {}

  const positive = name => parsePositive(params.get(name) ?? '')
  const hours = positive('horas')
  if (hours) values.hoursPerMonth = hours
  const duration = positive('duracao')
  if (duration) values.durationMinutes = Math.round(duration)

  const salaries = (params.get('salarios') ?? '').split(',').map(parsePositive).filter(Boolean)
  const average = positive('media')
  const people = Number(params.get('pessoas'))

  if (salaries.length >= 2) {
    values.mode = 'salaries'
    values.salaries = salaries
  } else if (average) {
    values.mode = 'average'
    values.average = average
    if (Number.isInteger(people) && people >= 2) values.participants = people
  }
  return values
}
