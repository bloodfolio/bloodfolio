const pulseRows = entries.map(({project})=>project)
const pulseCutoff = Date.parse(pulseRows[0]?.synced) - 14 * 86400000
function pulseList(selector, rows, detail, empty) {
  const list = $(selector)
  if (!rows.length) {
    list.previousElementSibling.insertAdjacentElement('afterend',document.createElement('small')).textContent = empty
    return
  }
  for (const project of rows.slice(0,4)) {
    const item = list.appendChild(document.createElement('li'))
    const link = item.appendChild(document.createElement('a'))
    link.href = `${projectPath(project)}index.html`
    link.textContent = titleFor(project.repo)
    item.append(` · ${detail(project)}`)
  }
}
pulseList('#pulse-stars',pulseRows.filter(p=>p.baseline && p.change>0).sort((a,b)=>b.change-a.change),
  p=>`+${p.change.toLocaleString('en-US')} stars since ${day(p.baseline)}`,'No star gains in the available history yet.')
pulseList('#pulse-versions',pulseRows.filter(p=>p.release && Date.parse(p.published)>=pulseCutoff)
  .sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)),
  p=>`${p.release} · ${day(p.published)}`,'No releases in the past 14 days.')
pulseList('#pulse-new',pulseRows.filter(p=>p.added*1000>=pulseCutoff).sort((a,b)=>b.added-a.added),
  p=>p.category,'No listings added in the past 14 days.')
for (const [date,stars] of JSON.parse($('#history-data').textContent).sort((a,b)=>b[0].localeCompare(a[0]))) {
  $('#pulse-history').appendChild(document.createElement('li')).textContent =
    `${day(date)} · ${stars.toLocaleString('en-US')} stars`
}
