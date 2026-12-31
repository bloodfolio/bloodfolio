import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const file = 'dist/index.html'
const terms = readFileSync('dist/terms.html','utf8')
assert.ok(terms.includes('id="report"') && terms.includes('security/advisories/new'))
assert.ok(!terms.includes('/*TOKENS*/') && !/<script\b/i.test(terms))
for (const asset of ['robots.txt','badge.svg']) {
  assert.equal(readFileSync(`dist/${asset}`,'utf8'),readFileSync(asset,'utf8'))
}
const page = readFileSync(file,'utf8').replace(/\r\n?/g,'\n')
const resources = readFileSync('dist/resources.html','utf8')
assert.ok(resources.includes('id="install"') && !resources.includes('%%RELEASE%%') && !page.includes('/*COMPONENTS*/'))
assert.ok(page.includes('href="resources.html#agents"') && resources.includes('id="agents"'))
assert.ok(resources.includes('anomalyco/blood/blob/HEAD/skills/blood/SKILL.md') &&
  resources.includes('https://blood-lang.org/llms.txt') && !/<script\b/i.test(resources))
const image = readFileSync('assets/social.png')
assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
assert.equal(image.readUInt32BE(16),1200)
assert.equal(image.readUInt32BE(20),600)
assert.ok(image.length < 5_000_000)
for (const tag of ['og:image','twitter:image']) {
  assert.ok(page.includes(`"${tag}" content="https://bloodfolio.com/social.png"`))
}
copyFileSync('assets/social.png','dist/social.png')
const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)]
assert.equal(scripts.length,1)
const script = scripts[0][1]
assert.ok(script.includes('function render()'))
const data = page.match(/<script id="data" type="application\/json">([^<]*)<\/script>/)
assert.ok(data, 'Expected a separate JSON data block')
const rows = JSON.parse(data[1])
assert.ok(rows.length > 0)
const sitemap = readFileSync('dist/sitemap.xml','utf8')
const directory = []
for (const {project,baseline,change,kind} of rows) {
  assert.ok(['official','community'].includes(kind))
  assert.match(baseline,/^(?:\d{4}-\d{2}-\d{2})?$/)
  assert.ok(Number.isSafeInteger(change))
  if (!baseline) assert.equal(change,0)
  assert.match(project.repo,/^[a-z0-9-]+\/[a-z0-9_.-]+$/i)
  assert.equal(project.daily.length,14)
  assert.ok(project.daily.every(Number.isSafeInteger))
  const path = `projects/${project.repo.toLowerCase()}/`
  const url = `https://bloodfolio.com/${path}`
  const details = readFileSync(`dist/${path}index.html`,'utf8')
  assert.ok(details.includes(`rel="canonical" href="${url}"`) && !/<script\b/i.test(details))
  assert.ok(sitemap.includes(`<loc>${url}</loc>`))
  const stars = project.stars.toLocaleString('en-US')
  const label = `BloodFolio: ${stars} GitHub stars`
  writeFileSync(`dist/${path}badge.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="176" height="24" role="img">
<title>${label}</title><rect width="176" height="24" rx="5" fill="#17171b"/>
<rect x="86" width="90" height="24" rx="5" fill="#cc2340"/>
<g fill="#fff" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">
<text x="43" y="16">BloodFolio</text><text x="131" y="16">${stars} stars</text></g></svg>`)
  directory.push({repo:project.repo,category:project.category,added:project.added,stars:project.stars})
}
writeFileSync('dist/directory.json',JSON.stringify(directory))
const hash = createHash('sha256').update(script).digest('base64')
const policy = [
  "default-src 'none'", `script-src 'sha256-${hash}'`, "style-src 'unsafe-inline'",
  'img-src data: https://raw.githubusercontent.com https://avatars.githubusercontent.com', 'connect-src https://bloodfolio.com/robots.txt',
  "base-uri 'none'", "form-action 'none'"
].join('; ')
const tag = `<meta http-equiv="Content-Security-Policy" content="${policy}">`
const clean = page.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">\n?/g,'')
writeFileSync(file,clean.replace('<meta charset="utf-8">',`$&\n${tag}`))
