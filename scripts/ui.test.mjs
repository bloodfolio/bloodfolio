import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

// Run against a disposable file, with the production script and its policy intact.
function checkPage() {
  const q = selector => document.querySelector(selector)
  const check = (ok,label) => {
    if (!ok) throw Error(label)
  }
  try {
    const count = JSON.parse(q('#data').textContent).length
    const logo = q('#drop')
    const trace = q('.pulse-trace')
    check(trace.getAttribute('d')===q('#wave').getAttribute('d'),'pulse follows the baseline')
    const reduced = new URLSearchParams(location.search).has('reduce')
    check(matchMedia('(prefers-reduced-motion: reduce)').matches===reduced,'motion preference is emulated')
    if (reduced) {
      check(!logo.getAnimations().length && getComputedStyle(trace).visibility==='hidden','reduced motion')
    } else {
      for (const [element,property] of [[logo,'transform'],[trace,'strokeDashoffset']]) {
        const animation = element.getAnimations()[0]
        check(animation,'animation started')
        animation.pause()
        animation.currentTime = 0
        const start = getComputedStyle(element)[property]
        animation.currentTime = animation.effect.getTiming().duration * .24
        check(getComputedStyle(element)[property]!==start,'animation changes '+property)
      }
    }
    check(q('#pulse-feed') && q('.pulse-highlights') && q('a[href="resources.html#install"]') && q('a[href="resources.html#agents"]'),'ecosystem navigation')
    const highlights = [...document.querySelectorAll('.pulse-highlights a.pulse-card')]
    check(highlights.length<=2 && new Set(highlights.map(card=>card.href)).size===highlights.length,
      'Pulse features distinct projects')
    const projects = JSON.parse(q('#data').textContent).map(row=>row.project)
    const bars = [...document.querySelectorAll('.pulse-activity rect')]
    check(bars.length===14 && bars.at(-1).classList.contains('partial'),'14 days with today marked as partial')
    for (const [index,bar] of bars.entries()) {
      const active = projects.filter(project=>project.daily[index]>0).length
      check(bar.textContent.endsWith(`: ${active} of ${count} projects`),'Pulse counts repositories, not individual commits')
    }
    check(document.querySelectorAll('#projects article').length === count,'project count')
    const group = kind=>q(`button[data-kind="${kind}"]`)
    const components = document.querySelectorAll('.component-card').length
    check(components===13 && !q('.component-card .stars'),'official components do not claim repository stats')
    for (const kind of ['official','community']) {
      group(kind).click()
      const expected = JSON.parse(q('#data').textContent).filter(row=>row.kind===kind).length
      check(document.querySelectorAll('#projects article').length===expected && q('#components').hidden,'repository type filter')
    }
    group('components').click()
    check(!q('#projects article') && !q('#components').hidden && getComputedStyle(q('#sort')).display==='none','components filter and controls')
    q('#search').value = 'bgrep'
    q('#search').dispatchEvent(new Event('input'))
    check(document.querySelectorAll('.component-card:not([hidden])').length===1,'component search')
    q('#search').value = ''
    group('all').click()
    check(q('h1') && document.documentElement.lang === 'en','language and heading')
    for (const button of document.querySelectorAll('button')) {
      check(button.textContent.trim() || button.getAttribute('aria-label'),'unnamed button')
    }
    for (const view of ['List','Grid']) {
      q(`[aria-label="${view} view"]`).click()
      check(q('#projects').classList.contains('list') === (view==='List'),'layout')
      check(document.documentElement.scrollWidth <= innerWidth,'horizontal overflow')
    }
    q('.save').click()
    q('#saved').click()
    check(document.querySelectorAll('#projects article').length===1 && q('#components').hidden,'favorites')
    q('.save').click()
    check(!q('#empty').hidden,'empty favorites')
    q('#saved').click()
    q('#search').value = 'no such project 93845'
    q('#search').dispatchEvent(new Event('input'))
    check(!q('#projects article') && q('#components').hidden,'search')
    q('#search').value = ''
    q('#search').dispatchEvent(new Event('input'))
    q('.chart').focus()
    q('.chart').dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}))
    check(q('.chart').getAttribute('aria-valuenow')==='1','keyboard chart')
    q('.project').click()
    check(q('dialog').open && q('#title').textContent,'project dialog')
    check(q('dialog nav a[href^="projects/"]'),'project page link')
    check(q('footer a[href="terms.html"]') && q('footer a[href="terms.html#report"]'),'terms and reporting')
    const report = new URL(q('#report').href)
    check(report.searchParams.get('template')==='report.yml' &&
      report.searchParams.get('listing')===q('dialog nav a').href,'report links to the selected repository')
    q('dialog button').click()
    check(!q('dialog').open,'close dialog')
    document.documentElement.dataset.test = 'passed'
  } catch (error) {
    document.documentElement.dataset.test = error.message
  }
}

const browser = process.env.BROWSER_BIN || (process.platform==='win32'
  ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'google-chrome')
const page = readFileSync('dist/index.html','utf8')
const script = `(${checkPage.toString()})()`.replace(/\r\n/g,'\n')
const hash = createHash('sha256').update(script).digest('base64')
const testPage = page.replace('script-src ',`script-src 'sha256-${hash}' `)
  .replace('</html>',`<script>${script}</script></html>`)
const dir = mkdtempSync(join(tmpdir(),'bloodfolio-'))
try {
  const file = join(dir,'index.html')
  writeFileSync(file,testPage)
  for (const [width,reduced] of [[375,false],[1280,false],[375,true]]) {
    const html = execFileSync(browser,[
      '--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      '--blink-settings=imagesEnabled=false',`--user-data-dir=${join(dir,`${width}-${reduced}`)}`,
      ...(reduced?['--force-prefers-reduced-motion','--enable-blink-features=ForcePrefersReducedMotion']:[]),
      `--window-size=${width},900`,'--dump-dom',pathToFileURL(file).href+(reduced?'?reduce':'')
    ],{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']})
    const result = html.match(/<html[^>]*data-test="([^"]*)"/)?.[1]
    assert.equal(result,'passed',`${width}px: ${result || 'test script did not run'}`)
    console.log(`UI checks passed at requested width ${width}${reduced?' with reduced motion':''}`)
  }
} finally {
  rmSync(dir,{recursive:true,force:true,maxRetries:5})
}
