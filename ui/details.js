function details({project:p,status}) {
 const url = 'https://github.com/'+p.repo
 $('#report').href = 'https://github.com/bloodfolio/bloodfolio/issues/new?template=report.yml&listing='+encodeURIComponent(url)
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
  permalink.href = `${projectPath(p)}index.html`
  permalink.textContent = 'Project page'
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
