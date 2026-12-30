import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const site = 'https://bloodfolio.com'
const api = 'https://api.x.com/2'
const repository = 'bloodfolio/bloodfolio'
const request = (url, options={}) => fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(15000)})

export function announcements(rows, since) {
  if (!Number.isFinite(since) || !Array.isArray(rows)) throw Error('Invalid announcement cutoff or directory')
  const unique = new Map()
  for (const {repo,added} of rows) {
    if (typeof repo!=='string' || !/^[a-z\d][a-z\d-]{0,38}\/[a-z\d_.-]{1,100}$/i.test(repo) ||
        /^\.+$/.test(repo.split('/')[1]) || !Number.isSafeInteger(added)) throw Error('Invalid directory entry')
    if (added*1000<since) continue
    const key = repo.toLowerCase()
    const url = `${site}/projects/${key}/`
    const id = createHash('sha256').update(url).digest('hex')
    unique.set(key,{repo,added,url,id,text:`New on BloodFolio: ${repo}\n\n${url}`})
  }
  return [...unique.values()].sort((a,b)=>a.added-b.added || a.repo.localeCompare(b.repo))
}

export async function publishQueue(queue, {check, reserve, send, confirm}, limit=3) {
  let posted = 0
  for (const project of queue) {
    if (posted>=limit) break
    await check(project)
    if (!await reserve(project)) continue
    try {
      const id = await send(project)
      await confirm(project,id)
    } catch {
      throw Error(`Announcement outcome needs review for ${project.repo}; reservation ${project.id} retained`)
    }
    posted++
  }
  return posted
}

export async function xToken(fields) {
  const {X_CLIENT_ID:id,X_CLIENT_SECRET:secret} = process.env
  if (!id || !secret) throw Error('Missing X OAuth client configuration')
  const response = await request(`${api}/oauth2/token`,{
    method:'POST',
    headers:{Authorization:`Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`},
    body:new URLSearchParams(fields)
  })
  if (!response.ok) throw Error(`X OAuth returned HTTP ${response.status}`)
  const result = await response.json()
  if (!/^[\x21-\x7e]+$/.test(result.access_token || '') ||
      !/^[\x21-\x7e]+$/.test(result.refresh_token || '')) throw Error('X OAuth token response was incomplete')
  return result
}

async function main() {
  const publishing = process.argv.includes('--publish')
  if (publishing && (process.env.GITHUB_REPOSITORY!==repository || process.env.GITHUB_REF!=='refs/heads/main' ||
      !/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA || '') || !process.env.GITHUB_ACTIONS)) {
    throw Error('Publishing requires the BloodFolio workflow on main')
  }
  const directory = await request(`${site}/directory.json`,{cache:'no-store'})
  if (!directory.ok) throw Error(`Directory returned HTTP ${directory.status}`)
  const queue = announcements(await directory.json(),Date.parse(process.env.X_ANNOUNCE_FROM || ''))
  if (!publishing) {
    for (const {text} of queue) console.log(text)
    return
  }
  const gh = async (path,body) => request(`https://api.github.com/repos/${repository}/${path}`,{
    method:body?'POST':'GET', headers:{
      Authorization:`Bearer ${process.env.GH_TOKEN}`, Accept:'application/vnd.github+json',
      ...(body ? {'Content-Type':'application/json'} : {})
    }, body:body && JSON.stringify(body)
  })
  const pending = []
  for (const project of queue) {
    const response = await gh(`git/ref/tags/x-announcement/${project.id}`)
    if (response.status===404) pending.push(project)
    else if (!response.ok) throw Error(`GitHub ledger returned HTTP ${response.status}`)
    if (pending.length===3) break
  }
  if (!pending.length) return
  if (!process.env.X_REFRESH_TOKEN || !process.env.X_SECRET_ROTATION_TOKEN || !process.env.GH_TOKEN) {
    throw Error('X announcements are missing required GitHub Actions secrets')
  }
  const {access_token,refresh_token} = await xToken({grant_type:'refresh_token',refresh_token:process.env.X_REFRESH_TOKEN})
  // Persist the rotated credential before posting. Never put credentials in arguments or logs.
  execFileSync('gh',['secret','set','X_REFRESH_TOKEN','--repo',repository],{
    input:refresh_token,stdio:['pipe','ignore','ignore'],
    env:{...process.env,GH_TOKEN:process.env.X_SECRET_ROTATION_TOKEN}
  })
  const headers = {Authorization:`Bearer ${access_token}`}
  const identity = await request(`${api}/users/me`,{headers})
  if (!identity.ok || (await identity.json()).data?.username?.toLowerCase()!=='bloodfolio') {
    throw Error('The X token does not verify as @Bloodfolio')
  }
  await publishQueue(pending,{
    async check(project) {
      const page = await request(project.url)
      if (!page.ok || !(await page.text()).includes(`rel="canonical" href="${project.url}"`)) {
        throw Error(`Project is not yet visible: ${project.repo}`)
      }
    },
    async reserve({id}) {
      const ref = `refs/tags/x-announcement/${id}`
      const response = await gh('git/refs',{ref,sha:process.env.GITHUB_SHA})
      if (response.status===201) return true
      if (response.status===422 && (await gh(`git/ref/tags/x-announcement/${id}`)).ok) return false
      throw Error(`GitHub reservation returned HTTP ${response.status}`)
    },
    async send({text,id}) {
      const response = await request(`${api}/tweets`,{method:'POST',headers:{
        ...headers,'Content-Type':'application/json','Idempotency-Key':id
      },body:JSON.stringify({text})})
      if (response.status!==201) throw Error(`X returned HTTP ${response.status}`)
      const post = (await response.json()).data?.id
      if (!/^\d+$/.test(post || '')) throw Error('Missing X post ID')
      return post
    },
    async confirm(project,id) {
      console.log(`${project.repo}: https://x.com/Bloodfolio/status/${id}`)
    }
  })
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main()
