import { readFileSync } from 'node:fs'

const projects = {...JSON.parse(readFileSync('auto-projects.json','utf8')), ...JSON.parse(readFileSync('projects.json','utf8'))}
const app = readFileSync('ui/projects.js','utf8')
const logos = [...app.matchAll(/^ '([^']+\/[^']+)': '([^']+\.(?:png|svg|webp))'/gm)]
if (!logos.length) throw Error('No logo paths found')

async function check(url, image=false) {
  try {
    const response = await fetch(url, {method:'HEAD', signal:AbortSignal.timeout(15000)})
    if (!response.ok || (image && !response.headers.get('content-type')?.startsWith('image/'))) {
      throw Error(`Unexpected response: ${response.status}`)
    }
    console.log(`OK ${url}`)
  } catch (error) {
    console.error(`${url}: ${error.message}`)
    process.exitCode = 1
  }
}
await Promise.all(Object.keys(projects).map(repo=>check(`https://github.com/${repo}`)))
await Promise.all(logos.map(([,repo,path])=>check(`https://raw.githubusercontent.com/${repo}/HEAD/${path}`,true)))
