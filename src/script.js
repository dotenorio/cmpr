import { costAt, formatDuration, formatMoney, meetingRate, validateMeeting } from './cost.js'

// The meeting in progress is kept in localStorage, so reloading the page or
// reopening the app picks it up where it was.
const STORAGE_KEY = 'cmpr:meeting'
const LAST_KEY = 'cmpr:last'

const $ = selector => document.querySelector(selector)
const originalTitle = document.title
let ticker = null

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

function showAlert (message) {
  const alert = $('#alert')
  alert.textContent = message
  alert.hidden = !message
}

function selectedMode () {
  return $('input[name="registrationOption"]:checked').value
}

function showMode (mode) {
  $('#registrationSalaries').hidden = mode !== 'salaries'
  $('#registrationAverage').hidden = mode !== 'average'
}

function showScreen (inMeeting) {
  $('#formStart').hidden = inMeeting
  $('#boxMeeting').hidden = !inMeeting
  $('#formStop').hidden = !inMeeting
}

function render (meeting) {
  const elapsed = Date.now() - meeting.startedAt
  const cost = formatMoney(costAt(meeting.rate, elapsed))
  const duration = formatDuration(elapsed)

  $('#cost').textContent = cost
  $('#duration').textContent = duration
  $('#actualClock').textContent = new Date().toLocaleString('pt-BR')
  document.title = `${cost} / ${duration} :: ${originalTitle}`
}

function run (meeting) {
  $('#rate').textContent = formatMoney(meeting.rate)
  $('#initClock').textContent = new Date(meeting.startedAt).toLocaleString('pt-BR')
  $('#resume').hidden = true
  showScreen(true)

  render(meeting)
  clearInterval(ticker)
  // The cost comes from the clock, not from counting ticks, so a throttled
  // background tab still shows the right value when it wakes up.
  ticker = setInterval(() => render(meeting), 1000)
}

function start () {
  const mode = selectedMode()
  const result = validateMeeting({
    hoursPerMonth: $('input[name="hoursPerMonth"]').value,
    mode,
    salaries: [...document.querySelectorAll('input[name="salaries[]"]')].map(input => input.value),
    average: $('input[name="salaryAverage"]').value,
    participants: $('input[name="participants"]').value
  })

  if (result.error) {
    showAlert(result.error)
    return
  }
  showAlert('')

  const meeting = {
    startedAt: Date.now(),
    mode,
    salaries: result.salaries,
    rate: meetingRate(result.salaries, Number($('input[name="hoursPerMonth"]').value))
  }
  writeJson(STORAGE_KEY, meeting)
  run(meeting)
}

function showResume (report) {
  const salaries = report.mode === 'average'
    ? `${formatMoney(report.salaries[0])} (média)`
    : report.salaries.map(formatMoney).join('\n')

  $('#resumeParticipants > dd').textContent = report.salaries.length
  $('#resumeSalaries > dd').textContent = salaries
  $('#resumeRate > dd').textContent = formatMoney(report.rate)
  $('#resumeCost > dd').textContent = formatMoney(report.cost)
  $('#resumeInitClock > dd').textContent = new Date(report.startedAt).toLocaleString('pt-BR')
  $('#resumeDuration > dd').textContent = formatDuration(report.endedAt - report.startedAt)
  $('#resume').hidden = false
}

function stop () {
  const meeting = readJson(STORAGE_KEY)
  clearInterval(ticker)
  ticker = null
  document.title = originalTitle
  showScreen(false)
  writeJson(STORAGE_KEY, null)
  if (!meeting) return

  const endedAt = Date.now()
  const report = { ...meeting, endedAt, cost: costAt(meeting.rate, endedAt - meeting.startedAt) }
  writeJson(LAST_KEY, report)
  showResume(report)
}

function addSalaryField () {
  const label = document.createElement('label')

  const span = document.createElement('span')
  span.textContent = 'R$ '

  const input = document.createElement('input')
  Object.assign(input, { type: 'number', name: 'salaries[]', min: '0', step: '0.01', placeholder: '5000.00' })

  const remove = document.createElement('button')
  remove.type = 'button'
  remove.className = 'red'
  remove.title = 'Remover'
  remove.innerHTML = '&times;'
  remove.addEventListener('click', () => label.remove())

  label.append(span, input, remove)
  $('#salariesBox').append(label)
  input.focus()
}

document.querySelectorAll('input[name="registrationOption"]').forEach(option => {
  option.addEventListener('change', () => showMode(selectedMode()))
})
$('#addSalary').addEventListener('click', addSalaryField)
$('#startSalary').addEventListener('click', start)
$('#startAverage').addEventListener('click', start)
$('#stopMeet').addEventListener('click', stop)

showMode(selectedMode())
const current = readJson(STORAGE_KEY)
if (current && Number.isFinite(current.startedAt) && Number.isFinite(current.rate)) {
  run(current)
} else {
  const last = readJson(LAST_KEY)
  if (last && Number.isFinite(last.endedAt)) showResume(last)
}

function showUpdateBar (worker) {
  $('#updateBar').className = 'show'
  $('#reload').addEventListener('click', () => {
    worker.postMessage({ action: 'skipWaiting' })
  })
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          showUpdateBar(worker)
        }
      })
    })
  })

  let refreshing = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return
    refreshing = true
    window.location.reload()
  })
}
