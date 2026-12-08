import {
  DEFAULT_DURATION, costAt, formatDuration, formatMoney, meetingLink, meetingRate, parsePositive, readLink, validateMeeting
} from './cost.js'

// The meeting in progress is kept in localStorage, so reloading the page or
// reopening the app picks it up where it was.
const STORAGE_KEY = 'cmpr:meeting'
const LAST_KEY = 'cmpr:last'
const DEFAULT_SALARY = '1621.00' // Brazilian minimum wage in 2026
const MIN_PEOPLE = 2

const $ = selector => document.querySelector(selector)
const form = $('#setup')
const originalTitle = document.title
let ticker = null

const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

function readJson (key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

function writeJson (key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private mode or storage full: the meeting still runs, it just is not kept.
  }
}

function people (count) {
  return `${count} ${count === 1 ? 'pessoa' : 'pessoas'}`
}

function showAlert (message) {
  const alert = $('#alert')
  alert.textContent = message
  alert.hidden = !message
}

// Salary rows

function updateRemoveButtons () {
  const buttons = document.querySelectorAll('#salaries .remove')
  buttons.forEach(button => { button.disabled = buttons.length <= MIN_PEOPLE })
}

function addSalaryRow (value = '') {
  const row = $('#salaryRow').content.firstElementChild.cloneNode(true)
  const input = row.querySelector('input')
  input.value = value
  input.placeholder = DEFAULT_SALARY
  row.querySelector('.remove').addEventListener('click', () => {
    row.remove()
    updateRemoveButtons()
    updateEstimate()
  })
  $('#salaries').append(row)
  updateRemoveButtons()
  return input
}

// Screens

function selectedMode () {
  return form.elements.mode.value
}

function showMode () {
  const mode = selectedMode()
  $('#modeSalaries').hidden = mode !== 'salaries'
  $('#modeAverage').hidden = mode !== 'average'
  showAlert('')
  updateEstimate()
}

function readForm () {
  const mode = selectedMode()
  const hoursPerMonth = form.elements.hoursPerMonth.value
  const result = validateMeeting({
    hoursPerMonth,
    mode,
    salaries: [...document.querySelectorAll('#salaries input')].map(input => input.value),
    average: form.elements.average.value,
    participants: form.elements.participants.value
  })
  const duration = parsePositive(form.elements.duration.value)
  return {
    ...result,
    mode,
    hoursPerMonth: Number(hoursPerMonth),
    durationMinutes: duration ? Math.round(duration) : null
  }
}

function updateEstimate () {
  const { error, salaries, hoursPerMonth, durationMinutes } = readForm()
  $('#estimate').textContent = error || !durationMinutes
    ? '--'
    : formatMoney(costAt(meetingRate(salaries, hoursPerMonth), durationMinutes * 60 * 1000))
}

// Fills the form from a shared link (see meetingLink in cost.js).
function applyLink (values) {
  if (values.mode) form.elements.mode.value = values.mode
  if (values.salaries) {
    $('#salaries').replaceChildren()
    values.salaries.forEach(salary => addSalaryRow(String(salary)))
  }
  if (values.average) form.elements.average.value = values.average
  if (values.participants) form.elements.participants.value = values.participants
  if (values.hoursPerMonth) form.elements.hoursPerMonth.value = values.hoursPerMonth
  if (values.durationMinutes) form.elements.duration.value = values.durationMinutes
}

function showMeetingScreen (inMeeting) {
  $('#meeting').hidden = !inMeeting
  form.hidden = inMeeting
  if (inMeeting) $('#report').hidden = true
}

function render (meeting) {
  const elapsed = Date.now() - meeting.startedAt
  const cost = formatMoney(costAt(meeting.rate, elapsed))
  const duration = formatDuration(elapsed)

  $('#cost').textContent = cost
  $('#duration').textContent = duration
  document.title = `${cost} · ${duration} · CMPR`

  const planned = $('#planned')
  planned.hidden = !meeting.durationMinutes
  if (meeting.durationMinutes) {
    const plannedMs = meeting.durationMinutes * 60 * 1000
    const over = elapsed > plannedMs
    planned.classList.toggle('over', over)
    planned.textContent = over
      ? `Passou ${formatDuration(elapsed - plannedMs)} do previsto (${meeting.durationMinutes} min)`
      : `Previsto: ${formatMoney(costAt(meeting.rate, plannedMs))} em ${meeting.durationMinutes} min`
  }
}

function run (meeting) {
  $('#rate').textContent = formatMoney(meeting.rate)
  $('#people').textContent = people(meeting.salaries.length)
  $('#startedAt').textContent = time.format(meeting.startedAt)
  showMeetingScreen(true)

  render(meeting)
  clearInterval(ticker)
  // The cost comes from the clock, not from counting ticks, so a throttled
  // background tab still shows the right value when it wakes up.
  ticker = setInterval(() => render(meeting), 1000)
}

function reportText (report) {
  return [
    `Custo da reunião: ${formatMoney(report.cost)}`,
    `Duração: ${formatDuration(report.endedAt - report.startedAt)}`,
    `Participantes: ${report.salaries.length}`,
    `Custo por hora: ${formatMoney(report.rate)}`,
    `Calculado com o CMPR: ${location.origin}${location.pathname}`
  ].join('\n')
}

function showReport (report) {
  $('#reportCost').textContent = formatMoney(report.cost)
  $('#reportDuration').textContent = formatDuration(report.endedAt - report.startedAt)
  $('#reportStartedAt').textContent = dateTime.format(report.startedAt)
  $('#reportPeople').textContent = people(report.salaries.length)
  $('#reportRate').textContent = formatMoney(report.rate)
  $('#reportSalaries').textContent = report.mode === 'average'
    ? `Média salarial de ${formatMoney(report.salaries[0])}.`
    : `Salários: ${report.salaries.map(formatMoney).join(', ')}.`
  $('#report').hidden = false
}

// Actions

function start (event) {
  event.preventDefault()
  const result = readForm()

  if (result.error) {
    showAlert(result.error)
    return
  }
  showAlert('')

  const meeting = {
    startedAt: Date.now(),
    mode: result.mode,
    salaries: result.salaries,
    rate: meetingRate(result.salaries, result.hoursPerMonth),
    durationMinutes: result.durationMinutes
  }
  writeJson(STORAGE_KEY, meeting)
  run(meeting)
}

function stop () {
  const meeting = readJson(STORAGE_KEY)
  clearInterval(ticker)
  ticker = null
  document.title = originalTitle
  writeJson(STORAGE_KEY, null)
  showMeetingScreen(false)
  if (!meeting) return

  const endedAt = Date.now()
  const report = { ...meeting, endedAt, cost: costAt(meeting.rate, endedAt - meeting.startedAt) }
  writeJson(LAST_KEY, report)
  showReport(report)
}

async function copyText (button, text, label) {
  try {
    await navigator.clipboard.writeText(text)
    button.textContent = 'Copiado!'
  } catch {
    button.textContent = 'Não foi possível copiar'
  }
  setTimeout(() => { button.textContent = label }, 2000)
}

function copyLink () {
  const result = readForm()
  if (result.error) {
    showAlert(result.error)
    return
  }
  showAlert('')
  const link = meetingLink(location.href, result)
  copyText($('#copyLink'), link, 'Copiar link para a agenda')
}

async function copyReport () {
  const report = readJson(LAST_KEY)
  if (report) copyText($('#copyReport'), reportText(report), 'Copiar resumo')
}

// Start up

form.addEventListener('change', event => {
  if (event.target.name === 'mode') showMode()
})
form.addEventListener('input', updateEstimate)
form.addEventListener('submit', start)
$('#addSalary').addEventListener('click', () => addSalaryRow().focus())
$('#copyLink').addEventListener('click', copyLink)
$('#stop').addEventListener('click', stop)
$('#copyReport').addEventListener('click', copyReport)

for (let i = 0; i < MIN_PEOPLE; i++) addSalaryRow(DEFAULT_SALARY)
form.elements.duration.value = DEFAULT_DURATION
applyLink(readLink(location.search))
showMode()

const current = readJson(STORAGE_KEY)
const last = readJson(LAST_KEY)
if (last && Number.isFinite(last.endedAt) && Array.isArray(last.salaries)) showReport(last)
if (current && Number.isFinite(current.startedAt) && Number.isFinite(current.rate) && Array.isArray(current.salaries)) {
  run(current)
}

// Service worker: offline support and the "new version" toast.

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          $('#updateBar').hidden = false
          $('#reload').addEventListener('click', () => worker.postMessage({ action: 'skipWaiting' }))
        }
      })
    })
  })

  // Reload when a new version takes over, but not on the very first visit,
  // when the first service worker simply starts controlling the page.
  const hadController = Boolean(navigator.serviceWorker.controller)
  let refreshing = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing || !hadController) return
    refreshing = true
    window.location.reload()
  })
}
