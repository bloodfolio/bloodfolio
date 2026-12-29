import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const marker = '<!-- bloodfolio-submission -->'
const categories = new Set('Browser Design Directory Games Graphics Language Libraries Mobile Video Tools Other'.split(' '))
const repoPattern = /^https:\/\/github\.com\/([a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100})\/?$/i
const manual = message => ({decision:'manual', message})
const reject = message => ({decision:'rejected', message})
const decode = blob => Buffer.from(blob.content, 'base64').toString('utf8')
const listed = (names, repo) => names.some(name=>name.toLowerCase()===repo.toLowerCase())
const rules = [
  ['Libraries', /\b(librar(?:y|ies)|sdk|component library|ui components|bindings|framework)\b/],
  ['Browser', /\b(web browser|browser engine)\b/],
  ['Games', /\b(games?|gaming|game engine)\b/],
  ['Mobile', /\b(mobile|android|ios)\b/],
  ['Video', /\b(video|film|video editing)\b/],
  ['Graphics', /\b(graphics|renderer|rendering)\b/],
  ['Design', /\b(design|prototyping)\b/],
  ['Directory', /\b(directory|catalog)\b/],
  ['Language', /\b(compiler|interpreter)\b/],
  ['Tools', /\b(tools?|cli|editor|terminal|utility|command line)\b/]
]

function inferCategory(info) {
  for (const value of [(info.topics || []).join(' '),info.description]) {
    const words = value.toLowerCase().replaceAll('-',' ')
    const match = rules.find(([,pattern])=>pattern.test(words))
    if (match) return match[0]
  }
  return 'Other'
}

export async function review(body, names, get) {
  const sections = body.replaceAll('\r','').split(/^### (.+)$/m)
  const field = label => {
    const index = sections.findIndex((value,i)=>i%2===1 && value===label)
    return index<0 ? '' : sections[index+1].trim()
  }
  const repo = field('Public GitHub repository').match(repoPattern)?.[1]?.replace(/\.git$/i, '')
  if (!repo || /^\.*$/.test(repo.split('/')[1])) {
    return reject('Use a public URL in the form `https://github.com/owner/repo`. Correct it and reopen this issue.')
  }
  if (listed(names, repo)) return reject('Already listed in BloodFolio.')
  const info = await get(`repos/${repo}`)
  if (!info?.node_id || info.private || info.visibility !== 'public') return manual('Public repository identity could not be confirmed.')
  const name = info.full_name
  if (listed(names, name)) return reject('Already listed in BloodFolio.')
  if (name.toLowerCase() !== repo.toLowerCase() || info.archived || info.fork || info.disabled) {
    return manual('Moved, archived, disabled or forked repository. Please check its status and origin.')
  }
  if (!info.description?.trim()) return manual('The GitHub repository needs a description.')
  const legacy = field('Category')
  const category = categories.has(legacy) ? legacy : inferCategory(info)
  const tree = await get(`repos/${name}/git/trees/HEAD?recursive=1`)
  if (!tree || tree.truncated) return manual('Incomplete file scan.')
  const files = tree.tree.filter(f=>f.type==='blob' && /^100(644|755)$/.test(f.mode) && f.size>0 && f.size<=262144)
  const manifest = files.find(f=>f.path==='package.blood')
  const sources = files.filter(f=>/^(?:src\/.*|[^/]+)\.blood$/.test(f.path) && !/(^|\/)package\.blood$/.test(f.path))
  if (!manifest || !sources.length) return manual('Could not confirm a root package and Blood source files.')
  const read = async file => decode(await get(`repos/${name}/git/blobs/${file.sha}`))
  const config = await read(manifest)
  if (!/^\s*Package\s*\{/.test(config) || !/\bname\s*:\s*"[^"]+"/.test(config)) {
    return manual('Check the Blood package manifest.')
  }
  for (const file of sources.sort((a,b)=>b.size-a.size).slice(0,3)) {
    const text = (await read(file)).replace(/\/\/.*$/gm,'').trim()
    if (text.length>=200 && /^namespace\s+[\w.]+/m.test(text) && /^(?:(?:pub|priv)\s+)?fn\s+\w+\s*\(/m.test(text)) {
      return {decision:'candidate', name, category, id:info.node_id, message:`Found a Blood package and source declarations in [${name}](https://github.com/${name}). Category: ${category}.`}
    }
  }
  return manual('Could not confirm substantive Blood source in the sampled files.')
}

export function api(path, ...args) {
  return JSON.parse(execFileSync('gh', ['api', path, ...args], {encoding:'utf8', maxBuffer:64 * 1024 * 1024}))
}

export async function processIssue(issue, repository, request) {
  const base = `repos/${repository}`
  const url = `${base}/issues/${issue.number}`
  let result
  try {
    const {sha} = request(`${base}/commits/main`)
    const curated = JSON.parse(decode(request(`${base}/contents/projects.json?ref=${sha}`)))
    const files = request(`${base}/contents/listings?ref=${sha}`)
    if (files.length>=1000) throw Error('Listing directory requires pagination')
    const names = files.filter(f=>f.name.endsWith('.json')).map(f=>f.name.slice(0,-5).replace('~','/'))
    result = await review(issue.body, [...Object.keys(curated), ...names], request)
    const current = request(url)
    if (current.state!=='open' || current.body!==issue.body) return
    if (result.decision==='candidate') {
      const branch = `submission/issue-${issue.number}-${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT}`
      request(`${base}/git/refs`, '-X','POST','-f',`ref=refs/heads/${branch}`,'-f',`sha=${sha}`)
      const registry = `${base}/contents/listings/${result.name.toLowerCase().replace('/','~')}.json`
      const projects = {[result.name]:{category:result.category, id:result.id}}
      const content = Buffer.from(JSON.stringify(projects,null,2)+'\n').toString('base64')
      request(registry, '-X','PUT','-f',`branch=${branch}`,'-f',`content=${content}`,
        '-f',`message=List ${result.name} from submission #${issue.number}`)
      const query = new URLSearchParams({
        expand:'1', title:`List ${result.name}`,
        body:`Review https://github.com/${result.name} for the ${result.category} category.\n\nCloses #${issue.number}`
      })
      result.link = `https://github.com/${repository}/compare/main...${branch}?${query}`
    }
  } catch {
    result = manual('The GitHub check or directory update could not complete. Verify the repository and retry.')
  }
  const outcome = {
    candidate:`Ready for review. [Create a pull request](${result.link}). A maintainer must merge it before publication.`,
    rejected:'Not added. Closing this submission.',
    manual:'Pending maintainer review. No automatic changes were made to the directory.'
  }
  const body = `${marker}\n### Submission check\n\n${result.message}\n\n${outcome[result.decision]}`
  const comments = `${url}/comments`
  const prior = request(comments, '--paginate', '--slurp').flat().find(c =>
    c.user.login === 'github-actions[bot]' && c.body.startsWith(marker))
  if (prior?.body !== body) {
    request(prior ? `${base}/issues/comments/${prior.id}` : comments, '-X', prior ? 'PATCH' : 'POST', '-f', `body=${body}`)
  }
  if (result.decision === 'rejected') {
    request(url,'-X','PATCH','-f','state=closed','-f','state_reason=not_planned')
  } else if (result.name && issue.title==='Project submission') {
    request(url,'-X','PATCH','-f',`title=Project: ${result.name}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {issue} = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'))
  await processIssue(issue, process.env.GITHUB_REPOSITORY, api)
}
