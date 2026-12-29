const date = value => new Date(value).toISOString().slice(0,10)
const day = value => new Date(value).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
const timestamp = value => `${day(value)}, ${date(value).slice(0,4)} · ${new Date(value).toISOString().slice(11,16)}`
const relative = value => {
 const minutes = Math.max(0,Math.floor((Date.now()-Date.parse(value))/60000))
 if (minutes < 1) return 'just now'
 if (minutes < 60) return `${minutes}m ago`
 if (minutes < 1440) return `${Math.floor(minutes/60)}h ago`
 return minutes < 43200 ? `${Math.floor(minutes/1440)}d ago` : date(value)
}
const total = p => p.daily.reduce((a,b)=>a+b,0)
if (entries.length) {
 const synced = entries[0].project.synced
 $('#sync').textContent = `Synced ${timestamp(synced)} UTC`
 const sum = metric => entries.reduce((count,{project})=>count+metric(project),0)
 const since = Date.parse(date(synced))-13*86400000
 for (const [value,label] of [
   [entries.length,'Projects'],[sum(p=>p.stars),'GitHub stars'],
   [sum(total),'Commits in 14 days'],
   [sum(p=>Number(Date.parse(p.published)>=since)),'Projects with a release in 14 days']
 ]) {
   const stat = $('#overview').appendChild(document.createElement('div'))
   stat.appendChild(document.createElement('b')).textContent = value.toLocaleString('en-US')
   stat.append(label)
 }
 $('#sync').title = new Date(synced).toUTCString()
}
function chart(p) {
 const chart = document.createElement('div')
 chart.className = 'chart'
 chart.tabIndex = 0
 chart.setAttribute('role','slider')
 chart.setAttribute('aria-label',`${titleFor(p.repo)} daily commits`)
 chart.setAttribute('aria-valuemin','1')
 chart.setAttribute('aria-valuemax',p.daily.length)
 const peak = Math.max(1,...p.daily)
 p.daily.forEach((n,i)=>{
   const bar = chart.appendChild(document.createElement('i'))
   bar.style.setProperty('--bar',n ? `${Math.max(12,n/peak*100)}%` : '2px')
   if (!n) bar.className = 'flat'
   bar.onpointerenter = ()=>show(i)
   bar.onpointerdown = ()=>show(i)
 })
 let index = p.daily.length-1
 function show(i) {
   index = Math.max(0,Math.min(i,p.daily.length-1))
   const n = p.daily[index]
   const label = `${day(Date.parse(p.synced)-(13-index)*86400000)} · ${n} ${n===1?'commit':'commits'}`
   chart.querySelector('.current')?.classList.remove('current')
   chart.children[index].classList.add('current')
   chart.dataset.tip = label
   chart.setAttribute('aria-valuenow',index+1)
   chart.setAttribute('aria-valuetext',label)
 }
 chart.onblur = chart.onpointerleave = ()=>{
   delete chart.dataset.tip
   chart.querySelector('.current')?.classList.remove('current')
 }
 chart.onfocus = ()=>show(index)
 chart.onkeydown = e=>{
   const positions = {ArrowLeft:index-1,ArrowRight:index+1,ArrowUp:index+1,ArrowDown:index-1,Home:0,End:13}
   if (!Object.hasOwn(positions,e.key)) return
   e.preventDefault()
   show(positions[e.key])
 }
 show(index)
 chart.onblur()
 return chart
}
