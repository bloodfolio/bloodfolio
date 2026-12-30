import { registry } from './registry.mjs'
import { pathToFileURL } from 'node:url'
import { api, processIssue, review } from './submission.mjs'

const marker = '<!-- bloodfolio-topic:'
const limit = 3
const validName = /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i
const bot = 'github-actions[bot]'

function withManifest(items, request) {
  const matches = []
  for (let offset=0;offset<items.length;offset+=20) {
    const batch = items.slice(offset,offset+20)
    const fields = batch.map(({full_name},i)=>{
      const [owner,name] = full_name.split('/')
      return `r${i}:repository(owner:"${owner}",name:"${name}"){object(expression:"HEAD:package.blood"){... on Blob{byteSize}}}`
    })
    const {data} = request('graphql','-f',`query=query {${fields.join(' ')}}`)
    matches.push(...batch.filter((_,i)=>data[`r${i}`]?.object?.byteSize>0))
  }
  return matches
}

export async function discover(repository, registry, request, publish = false) {
  const issues = `repos/${repository}/issues`
  const seen = new Set([...Object.keys(registry),repository].map(name=>name.toLowerCase()))
  const ids = new Set(Object.values(registry).map(item=>item.id).filter(Boolean))
  const scope = 'is:public archived:false fork:false'
  const found = []
  // Always check recent updates. Rotate older projects through monthly creation windows.
  const now = new Date()
  const months = Math.max(1,(now.getUTCFullYear()-2026)*12+now.getUTCMonth()+1)
  const month = Math.floor(now.getTime()/3600000) % (months+1)
  const start = new Date(Date.UTC(2026,month,1)).toISOString().slice(0,10)
  const end = new Date(Date.UTC(2026,month+1,0)).toISOString().slice(0,10)
  const window = month===months ? 'created:<2026-01-01' : `created:${start}..${end}`
  const filters = ['topic:blood','topic:blood-lang','"written in blood" in:description',
    `"blood programming language" in:readme ${window}`]
  const batches = []
  for (const filter of filters) {
    const result = request(`search/repositories?q=${encodeURIComponent(`${filter} ${scope}`)}&sort=updated&per_page=50`)
    if (result.incomplete_results) console.warn('Partial search results; the next run will search again.')
    batches.push(result.items)
  }
  for (let index=0;index<50;index++) {
    for (const batch of batches) if (batch[index]) found.push(batch[index])
  }
  console.log(`Found ${found.length} topic matches.`)
  if (!found.length) return []
  const history = request(`${issues}?state=all&per_page=100`,'--paginate','--slurp').flat()
  const pending = []
  for (const issue of history) {
    if (issue.pull_request) continue
    const body = issue.body || ''
    const match = body.match(/^### Public GitHub repository\s+https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/?\s*$/im)
    const automated = (issue.user.login===bot || issue.user.login===process.env.APP_LOGIN) && body.includes(marker)
    if (match && (issue.state==='open' || automated)) seen.add(match[1].replace(/\.git$/i,'').toLowerCase())
    if (automated) {
      const id = body.split(marker)[1].split(' -->')[0]
      ids.add(id)
      if (issue.state==='open' && issue.comments===0) pending.push(issue)
    }
  }
  const queue = pending.slice(0,limit)
  const candidates = []
  for (const item of found) {
    const name = item.full_name
    if (!validName.test(name) || /^\.+$/.test(name.split('/')[1]) || seen.has(name.toLowerCase()) ||
        !item.node_id || ids.has(item.node_id) || item.private || item.archived || item.fork || item.disabled ||
        !item.description?.trim()) continue
    seen.add(name.toLowerCase())
    ids.add(item.node_id)
    candidates.push(item)
  }
  for (const item of withManifest(candidates,request).slice(0,25)) {
    if (queue.length>=limit) break
    const name = item.full_name
    const body = `${marker}${item.node_id} -->\nDiscovered through GitHub search for Blood projects.\n\n` +
      `### Public GitHub repository\n\nhttps://github.com/${name}`
    let result
    try {
      result = await review(body,Object.keys(registry),request)
    } catch {
      console.warn(`Could not verify ${name}; skipping this run.`)
      continue
    }
    if (result.decision!=='candidate' || result.id!==item.node_id) continue
    queue.push({title:`Project: ${name}`,body})
  }
  for (const entry of queue) {
    console.log(`${publish?'Checking':'Preview'}: ${entry.title}`)
    if (!publish) continue
    const issue = entry.number ? entry : request(issues,'-X','POST','-f',`title=${entry.title}`,'-f',`body=${entry.body}`)
    // The submission workflow skips our own events; handle discovery here.
    await processIssue(issue,repository,request)
  }
  return queue
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const publish = process.argv.includes('--publish')
  if (publish && (!process.env.GITHUB_ACTIONS || process.env.GITHUB_REF!=='refs/heads/main')) {
    throw Error('Publishing requires GitHub Actions on main.')
  }
  await discover(process.env.GITHUB_REPOSITORY || 'bloodfolio/bloodfolio',registry(),api,publish)
}
