const entries = JSON.parse(document.getElementById('data').textContent)
// Use project artwork from upstream, never the repository owner's avatar.
const logos = {
 'anomalyco/bloodshot': 'docs/brand/bloodshot-dark.svg',
 'R44VC0RP/bleed': 'web/public/brand/icon-192.png',
 'R44VC0RP/bloom': 'art/logo.png',
 'anomalyco/blood': 'site/public/apple-touch-icon.png',
 'erkamyaman/blood-native': 'assets/icon.svg',
 'BenGFly/retina': 'assets/icon.svg',
 'ilyasakin/bloodpdf': 'web/assets/icon.svg',
 'G-man3207/Hemoglobin': 'brand/icon.svg'
}
const names = {
 bloodfolio:'BloodFolio', bloodshot:'Bloodshot', bleed:'Bleed', bloom:'Bloom',
 blood:'Blood', 'blood-native':'Blood Native', batatui:'Batatui', retina:'Retina', bloodpdf:'BloodPDF'
}
const titleFor = repo => names[repo.split('/')[1]] || repo.split('/')[1]
const initials = {
 Blood:'BL', Bloodshot:'BS', Bleed:'BE', Bloom:'BM', 'Blood Native':'BN',
 BloodPDF:'BP', Batatui:'BT', Hemoglobin:'HG', Retina:'RE'
}
const $ = selector => document.querySelector(selector)
$('form').onsubmit = e=>e.preventDefault()
$('dialog button').onclick = ()=>$('dialog').close()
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
const categories = ['All categories',...new Set(entries.map(e=>e.project.category).sort())]
const categoryIndex = menu('#category',categories)
const activity = ['All activity','Active','Recent','Quiet','Dormant','Archived']
const activityIndex = menu('#activity',activity)
const sortIndex = menu('#sort',['Latest commit','Most stars','Most issues','Most commits','Trending','Recently added'])
let favorites = new Set()
try { favorites = new Set(JSON.parse(localStorage.getItem('favorites') || '[]')) } catch {}
const saved = $('#saved')
const onlySaved = ()=>saved.getAttribute('aria-pressed')==='true'
saved.onclick = ()=>{
 saved.setAttribute('aria-pressed',String(!onlySaved()))
 render()
}
let noticeTimer
function notify(text) {
 clearTimeout(noticeTimer)
 $('#notice').textContent = text
 noticeTimer = setTimeout(()=>$('#notice').textContent='',2500)
}
const projectLink = p => `https://bloodfolio.com/#/${p.repo}`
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
function details({project:p,status}) {
 const url = 'https://github.com/'+p.repo
 $('#health').className = `state ${status}`
 $('#health').textContent = status
 const days = p.daily.filter(n=>n>0).length
 $('#maintenance').textContent = `${days} of 14 days with commits · ` +
   (p.archived ? 'Repository archived' : p.enabled
     ? `Issues: ${p.closed.toLocaleString('en-US')} closed overall · ${p.issues.toLocaleString('en-US')} open`
     : 'Issue tracking disabled')
 $('#title').textContent = titleFor(p.repo)
 $('#owner').textContent = `@${p.repo.split('/')[0]} · ${p.category}`
 $('#description').textContent = p.description
 $('#history').textContent = `${total(p).toLocaleString('en-US')} ${total(p)===1?'commit':'commits'} in 14 days · default branch`
 $('#bars').replaceChildren(chart(p))
 $('#message').textContent = `Latest commit · ${relative(p.commit)} — ${p.message}`
 const stats = $('dl')
 stats.replaceChildren()
 for(const [key,value] of Object.entries({
   'Last commit (UTC)':timestamp(p.commit),'Latest release':p.release || 'None published',
   ...(p.published ? {'Published (UTC)':timestamp(p.published)} : {}),
   'Open pull requests':p.pulls,'Forks':p.forks,'Stars':p.stars,
   'License':p.license && p.license!=='NOASSERTION'?p.license:'See repository'
 })) {
   stats.appendChild(document.createElement('dt')).textContent = key
   stats.appendChild(document.createElement('dd')).textContent = value
 }
 const links = $('dialog nav')
 links.replaceChildren()
 for(const [label,href] of [['GitHub',url],['Issues',p.enabled?url+'/issues':''],['Releases',p.release?url+'/releases':''],['Pull requests',url+'/pulls'],['Website',p.repo==='bloodfolio/bloodfolio'?'':p.website]]) {
   if (!/^https:\/\//i.test(href)) continue
   const a = links.appendChild(document.createElement('a'))
   a.href = href
   a.textContent = label+' ↗'
 }
 const permalink = links.appendChild(document.createElement('a'))
 permalink.href = projectLink(p)
 permalink.textContent = 'Permalink'
 if (!$('dialog').open) $('dialog').showModal()
}
function openFromHash() {
 const match = entries.find(({project})=>`#/${project.repo}`.toLowerCase()===location.hash.toLowerCase())
 if (match) details(match)
 else $('dialog').close()
}
window.addEventListener('hashchange',openFromHash)
$('dialog').onclose = ()=>{
 if (location.hash.startsWith('#/') && !$('dialog').open) history.replaceState(null,'',location.href.split('#')[0])
}
function render() {
 const term = $('#search').value.trim().toLowerCase()
 const category = categoryIndex()
 const state = activityIndex()
 const list = entries.filter(({project:p,status}) => (!category || p.category === categories[category])
   && (!onlySaved() || favorites.has(p.repo))
   && (!state || status===activity[state])
   && `${p.repo} ${titleFor(p.repo)} ${p.description} ${p.category}`.toLowerCase().includes(term))
 const sort = sortIndex()
 const metrics = [p=>Date.parse(p.commit),p=>p.stars,p=>p.issues,total,
   p=>p.baseline?p.stars-p.previous:-Infinity,p=>p.added]
 const score = metrics[sort]
 list.sort(({project:a},{project:b})=>score(b)-score(a) || Date.parse(b.commit)-Date.parse(a.commit))
 const baseline = list.find(e=>e.project.baseline)?.project.baseline
 $('#trend').hidden = sort!==4
 $('#trend').textContent = baseline ? `Net star change since ${day(baseline)} · Projects without history appear last.` :
   'Collecting daily star totals. Trending will appear after the next daily snapshot.'
 $('#projects').replaceChildren()
 for (const {project:p,status} of list) {
   const url = 'https://github.com/'+p.repo
   const card = $('#card').content.firstElementChild.cloneNode(true)
   const find = selector => card.querySelector(selector)
   find('.project').onclick = ()=>{
     details({project:p,status})
     if (location.protocol==='https:' || location.protocol==='http:') history.pushState(null,'','#/'+p.repo)
   }
   const icon = find('.avatar')
   const title = titleFor(p.repo)
   const fallback = icon.appendChild(document.createElement('em'))
   fallback.textContent = initials[title] || title.slice(0,2).toUpperCase()
   if (p.repo === 'bloodfolio/bloodfolio') {
     const drop = $('#drop').cloneNode(true)
     drop.removeAttribute('id')
     drop.querySelector('defs').remove()
     icon.replaceChildren(drop)
   } else if (logos[p.repo]) {
     if (['anomalyco/bloodshot','R44VC0RP/bloom'].includes(p.repo)) icon.classList.add('wide')
     const image = new Image()
     image.alt = ''
     image.loading = 'lazy'
     image.decoding = 'async'
     image.referrerPolicy = 'no-referrer'
     image.onerror = ()=>image.remove()
     image.onload = ()=>fallback.remove()
     image.src = `https://raw.githubusercontent.com/${p.repo}/HEAD/${logos[p.repo]}`
     icon.append(image)
   }
   find('b').textContent = title
   find('.project small').textContent = p.category
   find('p').textContent = p.description
   find('.state').classList.add(status)
   find('.state').textContent = status
   find('.volume').prepend(chart(p))
   const commit = find('.activity a')
   commit.href = url+'/commits'
   commit.title = new Date(p.commit).toUTCString()
   find('.activity span').textContent = 'Last commit'
   find('time').dateTime = p.commit
   find('time').textContent = timestamp(p.commit)
   find('.volume small').textContent = `${total(p).toLocaleString('en-US')} ${total(p)===1?'commit':'commits'}`
   find('.stars').href = url+'/stargazers'
   find('.stars').append(p.stars.toLocaleString('en-US'))
   find('.stars').setAttribute('aria-label',`${p.stars} stars`)
   const age = Date.parse(p.synced)-p.added*1000
   find('.new').hidden = !p.added || age<0 || age>=7*86400000
   find('.new').title = `Added to BloodFolio on ${date(p.added*1000)}`
   if (sort===4 && p.baseline) {
     const change = p.stars-p.previous
     find('.change').textContent = change.toLocaleString('en-US',{signDisplay:'exceptZero'})
     find('.change').classList.toggle('up',change>0)
   }
   const save = find('.save')
   function updateSave() {
     save.setAttribute('aria-pressed',String(favorites.has(p.repo)))
     save.title = favorites.has(p.repo)?'Remove from favorites':'Add to favorites'
     save.setAttribute('aria-label',`${save.title}: ${title}`)
   }
   updateSave()
   save.onclick = ()=>{
     if (favorites.has(p.repo)) favorites.delete(p.repo)
     else favorites.add(p.repo)
     try { localStorage.setItem('favorites',JSON.stringify([...favorites])) }
     catch { notify('Favorites are available for this session only') }
     updateSave()
     if (onlySaved()) render()
   }
   find('.share').title = 'Copy project link'
   find('.share').setAttribute('aria-label',`Copy link to ${title}`)
   find('.share').onclick = ()=>copyLink(p)
   $('#projects').append(card)
 }
 $('#empty').hidden = list.length > 0
 $('#empty').textContent = onlySaved() && !favorites.size ? 'No favorites yet. Use the bookmark on a project to save it.' : 'No matches. Try a different search or filter.'
 $('#count').textContent = `${list.length} of ${entries.length} projects · Dates in UTC`
}
$('#search').oninput = render
render()
openFromHash()
