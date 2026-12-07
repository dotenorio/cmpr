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
