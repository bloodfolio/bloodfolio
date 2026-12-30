const pulseRows = entries.map(({project})=>project)
const starSamples = new Map(entries.map(({project,samples})=>[project.repo,samples]))
const pulseCutoff = Date.parse(pulseRows[0]?.synced) - 14 * 86400000
const starNumber = number=>number.toLocaleString('en-US')
const byDay = samples=>[...samples].sort(([a],[b])=>a.localeCompare(b))
function pulseCandles(samples, sharedRange=0) {
  const series = byDay(samples)
  if (series.length<2) return null
  const coords = series.map(([,stars])=>stars)
  const low = Math.min(...coords)
  const range = Math.max(sharedRange,Math.max(...coords)-low)
  const plotWidth = 240
  const space = plotWidth/(series.length-1)
  const y = stars=>range ? 57-46*(stars-low)/range : 34
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('class','pulse-candles')
  svg.setAttribute('viewBox',`0 0 ${plotWidth} 68`)
  svg.setAttribute('preserveAspectRatio','none')
  svg.setAttribute('role','img')
  svg.setAttribute('aria-label',`Star snapshots: ${series.map(([date,stars])=>`${day(date)} ${starNumber(stars)}`).join(', ')}`)
  const line = svg.appendChild(document.createElementNS(svg.namespaceURI,'polyline'))
  line.setAttribute('points',coords.map((stars,i)=>`${6+i*(plotWidth-12)/(series.length-1)},${y(stars)}`).join(' '))
  line.setAttribute('class','pulse-snapshot-line')
  for (let i=1;i<series.length;i++) {
    const [from,a] = series[i-1]
    const [to,b] = series[i]
    const candle = svg.appendChild(document.createElementNS(svg.namespaceURI,'rect'))
    const top = Math.min(y(a),y(b))
    candle.setAttribute('x',String((i-.5)*space-Math.min(10,space/4)))
    candle.setAttribute('y',String(top))
    candle.setAttribute('width',String(Math.min(20,space/2)))
    candle.setAttribute('height',String(Math.max(2,Math.abs(y(a)-y(b)))))
    candle.setAttribute('rx','1.5')
    candle.setAttribute('class',b>a?'rise':b<a?'fall':'flat')
    candle.appendChild(document.createElementNS(svg.namespaceURI,'title')).textContent =
      `${day(from)}–${day(to)}: ${starNumber(a)} → ${starNumber(b)} stars`
  }
  return svg
}
function pulseCard(list, {title,value,href,label,plot}) {
  const card = list.appendChild(document.createElement('li')).appendChild(document.createElement(href?'a':'div'))
  card.className = 'pulse-card'
  if (href) card.href = href
  card.appendChild(Object.assign(document.createElement('span'),{className:'pulse-card-label',textContent:label}))
  card.appendChild(Object.assign(document.createElement('span'),{className:'pulse-card-title',textContent:title}))
  const metric = card.appendChild(document.createElement('span'))
  metric.className = 'pulse-card-value'
  metric.textContent = value
  if (plot) card.append(plot)
}
function pulseList(selector, rows, detail, empty) {
  const list = $(selector)
  if (!rows.length) {
    list.before(Object.assign(document.createElement('small'),{textContent:empty}))
    return
  }
  rows.slice(0,4).forEach((project,index)=>pulseCard(list,{
    title:titleFor(project.repo),href:`${projectPath(project)}index.html`,...detail(project,index)
  }))
}
const rising = pulseRows.filter(p=>p.baseline && p.change>0).sort((a,b)=>b.change-a.change)
const risingRange = Math.max(0,...rising.slice(0,4).map(project=>{
  const values = starSamples.get(project.repo).map(([,stars])=>stars)
  return values.length ? Math.max(...values)-Math.min(...values) : 0
}))
if (rising.length) $('#pulse-baseline').textContent = `Star gains since ${day(rising[0].baseline)}`
pulseList('#pulse-stars',rising,(p,index)=>({
  label:`#0${index+1}`,value:`+${starNumber(p.change)} stars`,plot:pulseCandles(starSamples.get(p.repo),risingRange)
}),'No star gains in the available history yet.')
pulseList('#pulse-versions',pulseRows.filter(p=>p.release && Date.parse(p.published)>=pulseCutoff)
  .sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)),
  p=>({label:day(p.published),value:p.release}),'No releases in the past 14 days.')
pulseList('#pulse-new',pulseRows.filter(p=>p.added*1000>=pulseCutoff).sort((a,b)=>b.added-a.added),
  p=>({label:p.category,value:`Listed ${day(p.added*1000)}`}),'No listings added in the past 14 days.')
const pulseHistory = byDay(JSON.parse($('#history-data').textContent))
const ecosystemPlot = pulseCandles(pulseHistory)
if (pulseHistory.length) {
  const [latest,total] = pulseHistory.at(-1)
  const chart = $('#pulse-chart')
  chart.appendChild(Object.assign(document.createElement('b'),{textContent:`${starNumber(total)} stars`}))
  chart.appendChild(Object.assign(document.createElement('small'),{
    textContent:ecosystemPlot ? `${day(pulseHistory[0][0])}–${day(latest)} · UTC snapshots` : 'More daily snapshots are needed to chart changes.'
  }))
  if (ecosystemPlot) chart.append(ecosystemPlot)
}
for (const [date,stars] of [...pulseHistory].reverse()) {
  pulseCard($('#pulse-history'),{label:'UTC snapshot',title:day(date),value:`${starNumber(stars)} stars`})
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
