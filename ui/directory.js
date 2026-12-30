function render() {
 const term = $('#search').value.trim().toLowerCase()
 const category = categoryIndex()
 const state = activityIndex()
 const license = licenseIndex()
 const kind = entryKind()
 const componentsOnly = kind==='components'
 $('form').classList.toggle('components-only',componentsOnly)
 let componentCount = 0
 for (const card of componentCards) {
   const visible = (componentsOnly || (kind==='all' && !state && !license && !onlySaved())) &&
     (!category || card.dataset.category===categories[category]) &&
     `${card.textContent} ${card.querySelector('a').href}`.toLowerCase().includes(term)
   card.hidden = !visible
   componentCount += Number(visible)
 }
 $('#components').hidden = componentCount===0
 const list = componentsOnly ? [] : entries.filter(({project:p,status,kind:source}) =>
    (kind==='all' || kind===source) && (!category || p.category === categories[category])
   && (!onlySaved() || favorites.has(p.repo))
   && (!state || status===activity[state])
   && (!license || licenseName(p.license)===licenses[license])
    && `${p.repo} ${titleFor(p.repo)} ${p.description} ${p.category} ${p.license}`.toLowerCase().includes(term))
 const sort = sortIndex()
 const metrics = [p=>Date.parse(p.commit),p=>p.stars,p=>p.issues,total,
   p=>p.baseline?p.change:-Infinity,p=>p.added]
 const score = metrics[sort]
 list.sort(({project:a},{project:b})=>score(b)-score(a) || Date.parse(b.commit)-Date.parse(a.commit))
 const baseline = list.find(e=>e.project.baseline)?.project.baseline
 $('#trend').hidden = componentsOnly || sort!==4
 $('#trend').textContent = baseline ? `Net star change since ${day(baseline)} · Projects without history appear last.` :
   'Collecting daily star totals. Trending will appear after the next daily snapshot.'
 $('#projects').replaceChildren()
 for (const {project:p,status,kind:source} of list) {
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
   } else {
     const image = new Image()
     image.alt = ''
     image.loading = 'lazy'
     image.decoding = 'async'
     image.referrerPolicy = 'no-referrer'
     image.onerror = ()=>image.remove()
     image.onload = ()=>fallback.remove()
     if (logos[p.repo]) {
       if (['anomalyco/bloodshot','R44VC0RP/bloom'].includes(p.repo)) icon.classList.add('wide')
       image.src = `https://raw.githubusercontent.com/${p.repo}/HEAD/${logos[p.repo]}`
     } else {
       image.src = `https://avatars.githubusercontent.com/${p.repo.split('/')[0]}?size=96`
     }
     icon.append(image)
   }
   find('b').textContent = title
    find('.project-category').textContent = p.category
    find('p').textContent = p.description
    const type = find('.entry-type')
    type.textContent = source==='official'?'Official repo':'Community repo'
    type.classList.toggle('official',source==='official')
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
     const change = p.change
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
 $('#empty').hidden = list.length + componentCount > 0
 $('#empty').textContent = !componentsOnly && onlySaved() && !favorites.size ?
   'No favorites yet. Use the bookmark on a project to save it.' : 'No matches. Try a different search or filter.'
 $('#count').textContent = `${list.length + componentCount} of ${entryCount} entries · Dates in UTC`
}
$('#search').oninput = render
render()
openFromHash()
