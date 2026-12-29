import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const marker = '<!-- bloodfolio-submission -->'
const repoPattern = /^https:\/\/github\.com\/([a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100})\/?$/i

export async function review(body, listed, get) {
  const field = body?.split(/^### Public GitHub repository[ \t]*\r?$/m)[1]?.split(/^### /m)[0].trim()
  const repo = field?.match(repoPattern)?.[1]?.replace(/\.git$/i, '')
  if (!repo || /^\.*$/.test(repo.split('/')[1])) return 'Enter a public repository URL in the form `https://github.com/owner/repo`.'
  const info = await get(`repos/${repo}`)
  if (!info || info.private) return 'Repository unavailable. Check the URL and public visibility.'
  const name = info.full_name
  const results = [`Public repository: [${name}](https://github.com/${name})`]
  if (listed.some(item => item.toLowerCase() === name.toLowerCase())) results.push('Already listed in BloodFolio.')
  if (info.archived) results.push('This repository is archived.')
  const tree = await get(`repos/${name}/git/trees/HEAD?recursive=1`)
  const files = tree?.tree.filter(item => item.type === 'blob' && item.mode !== '120000' && item.path.endsWith('.blood')) || []
  const sources = files.filter(item => !item.path.endsWith('/package.blood') && item.path !== 'package.blood')
  results.push(sources.length
    ? `Blood source candidates: ${sources.length}${tree.truncated ? '+' : ''} on the default branch.`
    : !tree || tree.truncated ? 'File scan incomplete. Please verify the source manually.'
    : 'No `.blood` source files found beyond any package manifests. Please link to the source.')
  return results.join('\n\n')
}

function api(path, ...args) {
  return JSON.parse(execFileSync('gh', ['api', path, ...args], {encoding:'utf8', maxBuffer:64 * 1024 * 1024}))
}

async function main() {
  const {issue} = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
  const listed = Object.keys(JSON.parse(readFileSync('projects.json', 'utf8')))
  let result
  try {
    result = await review(issue.body, listed, path => api(path))
  } catch {
    result = 'Could not complete the GitHub check. Verify the URL and visibility, or retry later.'
  }
  const body = `${marker}\n### Submission check\n\n${result}\n\nA maintainer must verify Blood usage and approve any listing.`
  const base = `repos/${process.env.GITHUB_REPOSITORY}/issues`
  const comments = `${base}/${issue.number}/comments`
  const prior = api(comments, '--paginate', '--slurp').flat().find(c =>
    c.user.login === 'github-actions[bot]' && c.body.startsWith(marker))
  if (prior?.body !== body) {
    api(prior ? `${base}/comments/${prior.id}` : comments, '-X', prior ? 'PATCH' : 'POST', '-f', `body=${body}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
