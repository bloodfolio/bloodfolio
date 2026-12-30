const pulseRows = entries.map(({project})=>project)
const pulseCutoff = Date.parse(pulseRows[0]?.synced) - 14 * 86400000
function pulseCard(list, title, value, href) {
  const card = list.appendChild(document.createElement('li')).appendChild(document.createElement(href?'a':'div'))
  card.className = 'pulse-card'
  if (href) card.href = href
  card.appendChild(document.createElement('span')).className = 'pulse-card-title'
  card.firstElementChild.textContent = title
  const metric = card.appendChild(document.createElement('span'))
  metric.className = 'pulse-card-value'
  metric.textContent = value
}
function pulseList(selector, rows, detail, empty) {
  const list = $(selector)
  if (!rows.length) {
    list.before(Object.assign(document.createElement('small'),{textContent:empty}))
    return
  }
  for (const project of rows.slice(0,4)) {
    pulseCard(list,titleFor(project.repo),detail(project),`${projectPath(project)}index.html`)
  }
}
const rising = pulseRows.filter(p=>p.baseline && p.change>0).sort((a,b)=>b.change-a.change)
if (rising.length) $('#pulse-baseline').textContent = `Star gains since ${day(rising[0].baseline)}`
pulseList('#pulse-stars',rising,p=>`+${p.change.toLocaleString('en-US')} stars`,'No star gains in the available history yet.')
pulseList('#pulse-versions',pulseRows.filter(p=>p.release && Date.parse(p.published)>=pulseCutoff)
  .sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)),
  p=>`${p.release} · ${day(p.published)}`,'No releases in the past 14 days.')
pulseList('#pulse-new',pulseRows.filter(p=>p.added*1000>=pulseCutoff).sort((a,b)=>b.added-a.added),
  p=>p.category,'No listings added in the past 14 days.')
for (const [date,stars] of JSON.parse($('#history-data').textContent).sort((a,b)=>b[0].localeCompare(a[0]))) {
  pulseCard($('#pulse-history'),day(date),`${stars.toLocaleString('en-US')} stars`)
}
const pulseButtons = [...document.querySelectorAll('.pulse-switch button')]
function showPulse(active) {
  for (const button of pulseButtons) {
    const selected = button===active
    button.setAttribute('aria-pressed',String(selected))
    document.getElementById(button.getAttribute('aria-controls')).hidden = !selected
  }
}
for (const button of pulseButtons) button.onclick = ()=>showPulse(button)
function openPulseFromHash() {
  const button = pulseButtons.find(control=>`#${control.getAttribute('aria-controls')}`===location.hash)
  if (!button) return
  showPulse(button)
  $('#pulse-feed').scrollIntoView()
}
window.addEventListener('hashchange',openPulseFromHash)
openPulseFromHash()
