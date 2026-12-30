const views = [...document.querySelectorAll('#views button')]
function setView(list) {
 $('#projects').classList.toggle('list',list)
 views.forEach((button,i)=>button.setAttribute('aria-pressed',String(list===(i===1))))
}
try { setView(localStorage.getItem('layout')==='list') } catch {}
views.forEach((button,i)=>button.onclick=()=>{
 setView(i===1)
 try { localStorage.setItem('layout',i===1?'list':'grid') } catch {}
})
function menu(selector, labels) {
 const root = $(selector)
 const trigger = root.querySelector('summary')
 const options = labels.map((label,i)=>{
   const option = document.createElement('button')
   option.type = 'button'
   option.textContent = label
   option.setAttribute('aria-pressed',String(i===0))
   option.onclick = ()=>{
     options.forEach(item=>item.setAttribute('aria-pressed',String(item===option)))
     trigger.querySelector('span').textContent = label
     root.open = false
     trigger.focus()
     render()
   }
   root.querySelector('div').append(option)
   return option
 })
 const selected = ()=>options.findIndex(item=>item.getAttribute('aria-pressed')==='true')
 root.onkeydown = e=>{
   if (e.key==='Escape') { root.open=false; trigger.focus(); return }
   if (!['ArrowDown','ArrowUp','Home','End'].includes(e.key)) return
   e.preventDefault()
   root.open = true
   const index = options.indexOf(e.target)
   const next = index<0 ? selected() : index+(e.key==='ArrowDown'?1:-1)
   options[e.key==='Home'?0:e.key==='End'?options.length-1:(next+options.length)%options.length].focus()
 }
 root.onfocusout = e=>{if (e.relatedTarget && !root.contains(e.relatedTarget)) root.open=false}
 document.addEventListener('pointerdown',e=>{if(!root.contains(e.target)) root.open=false})
 return selected
}
const componentCards = [...document.querySelectorAll('.component-card')]
const groupButtons = [...document.querySelectorAll('.directory-groups button')]
const entryCount = entries.length + componentCards.length
const entryKind = ()=>groupButtons.find(button=>button.getAttribute('aria-pressed')==='true').dataset.kind
for (const button of groupButtons) {
  const kind = button.dataset.kind
  const count = kind==='all' ? entryCount : kind==='components' ? componentCards.length :
    entries.filter(entry=>entry.kind===kind).length
  button.querySelector('span').textContent = count
  button.onclick = ()=>{
    for (const other of groupButtons) other.setAttribute('aria-pressed',String(other===button))
    render()
  }
}
const categories = ['All categories',...new Set([
  ...entries.map(e=>e.project.category),...componentCards.map(card=>card.dataset.category)
].sort())]
const categoryIndex = menu('#category',categories)
const activity = ['All activity','Active','Recent','Quiet','Dormant','Archived']
const activityIndex = menu('#activity',activity)
const licenseName = value => value && value !== 'NOASSERTION' ? value : 'No license'
const licenses = ['All licenses', ...new Set(entries.map(e => licenseName(e.project.license)).sort())]
if (!licenses.includes('MIT')) licenses.push('MIT')
const licenseIndex = menu('#license', licenses)
const sortIndex = menu('#sort',['Latest commit','Most stars','Most issues','Most commits','Trending','Recently added'])
let favorites = new Set()
try { favorites = new Set(JSON.parse(localStorage.getItem('favorites') || '[]')) } catch {}
const saved = $('#saved')
const onlySaved = ()=>saved.getAttribute('aria-pressed')==='true'
 saved.onclick = ()=>{
  saved.setAttribute('aria-pressed',String(!onlySaved()))
  render()
 }
 $('#discover-link').onclick = ()=>{ if (onlySaved()) saved.click() }
let noticeTimer
function notify(text) {
 clearTimeout(noticeTimer)
 $('#notice').textContent = text
 noticeTimer = setTimeout(()=>$('#notice').textContent='',2500)
}
const projectPath = p => `projects/${p.repo.toLowerCase()}/`
const projectLink = p => `https://bloodfolio.com/${projectPath(p)}`
async function copyLink(p) {
 const link = projectLink(p)
 try {
   await navigator.clipboard.writeText(link)
 } catch {
   const input = document.body.appendChild(document.createElement('textarea'))
   input.value = link
   input.style.position = 'fixed'
   input.select()
   let copied = false
   try { copied = document.execCommand('copy') } catch {} finally { input.remove() }
   if (!copied) return window.prompt('Copy project link',link)
 }
 notify('Project link copied')
}
