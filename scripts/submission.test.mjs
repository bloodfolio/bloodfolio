import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { review, processIssue } from './submission.mjs'

const body = `### Public GitHub repository

https://github.com/Team/App.git

### Category

Tools

### How does the project use Blood?

Blood generates the static directory. https://github.com/Team/App/blob/main/main.blood`.replaceAll('\n','\r\n')
const blob = text => ({content:Buffer.from(text).toString('base64')})
const info = {full_name:'Team/App',node_id:'repo42',visibility:'public',description:'Example project'}
const tree = ['package.blood','main.blood'].map(path=>({path,type:'blob',mode:'100644',size:500,sha:path}))
function get(path) {
  if (path==='repos/Team/App') return info
  if (path.includes('/trees/')) return {tree}
  if (path.includes('/blobs/')) return blob(readFileSync(path.split('/').pop()))
  throw Error(`Unexpected request: ${path}`)
}

test('rejects invalid URLs and duplicates without requesting source',async()=>{
  for (const url of ['https://example.com/a/b','https://github.com/a/..','https://github.com/a/b?x=1']) {
    const result = await review(body.replace('https://github.com/Team/App.git',url),[],assert.fail)
    assert.equal(result.decision,'rejected')
  }
  assert.equal((await review(body,['team/app'],assert.fail)).decision,'rejected')
})
test('uncertain matches stay open',async()=>{
  for (const changes of [{fork:true},{archived:true},{visibility:'private'},{description:''},{node_id:null},
    {description:'Visit https://example.org'},{description:'Spoof \u202e text'}]) {
    assert.equal((await review(body,[],()=>({...info,...changes}))).decision,'manual')
  }
  for (const scan of [{tree,truncated:true},{tree:tree.slice(0,1)},{tree:tree.slice(1)}]) {
    assert.equal((await review(body,[],p=>p.includes('/trees/')?scan:get(p))).decision,'manual')
  }
  const stub = p=>p.endsWith('/main.blood')?blob('namespace app\nfn placeholder() {}'):get(p)
  assert.equal((await review(body,[],stub)).decision,'manual')
})
test('a single repository link is enough; GitHub topics take priority',async()=>{
  const form = '### Public GitHub repository\n\nhttps://github.com/Team/App'
  const result = await review(form,[],p=>p==='repos/Team/App'
    ? {...info,topics:['blood','component-library','design-system'],description:'UI design tool'}:get(p))
  assert.equal(result.decision,'candidate')
  assert.equal(result.category,'Libraries')
  assert.equal((await review(form,[],get)).category,'Other')
  assert.equal((await review(form,[],p=>p==='repos/Team/App'?{...info,description:'Command-line tool'}:get(p))).category,'Tools')
})
const issue = {number:42,body,state:'open'}
async function simulate({text=body, conflict=false, edited=false,files=[],login}={}) {
  const writes = []
  const request = (path,...args)=>{
    if (args[0]==='-X') {
      if (args[1]==='PUT' && conflict) throw Error('Conflict')
      writes.push({path,args})
      if (path.endsWith('/pulls')) return {html_url:'https://github.com/bloodfolio/bloodfolio/pull/99'}
    } else if (path.endsWith('/commits/main')) return {sha:'mainSHA'}
    else if (path.includes('/contents/listings?')) return files
    else if (path.includes('/contents/')) return {...blob('{}'),sha:'original'}
    else if (path.endsWith('/comments')) return [[]]
    else if (path.endsWith('/42')) return {...issue,body:edited?'changed':text}
    else return get(path)
  }
  await processIssue({...issue,body:text},'bloodfolio/bloodfolio',request,login)
  return writes
}
test('app opens a PR without approving or merging it',async()=>{
  const writes = await simulate({login:'example[bot]'})
  assert.deepEqual(writes.map(w=>w.path.split('/').pop()),['refs','team~app.json','pulls','comments'])
  assert.ok(writes[2].args.includes('base=main'))
  assert.match(writes[3].args.at(-1),/View pull request.*pull\/99/)
})
test('prepares a review branch and leaves the issue open with a PR link',async()=>{
  const writes = await simulate()
  assert.deepEqual(writes.map(w=>w.args[1]),['POST','PUT','POST'])
  assert.ok(writes[0].path.endsWith('/git/refs'))
  const branch = writes[0].args.find(arg=>arg.startsWith('ref=refs/heads/submission/issue-42-')).slice(15)
  assert.ok(writes[1].path.endsWith('/contents/listings/team~app.json'))
  assert.ok(writes[1].args.includes(`branch=${branch}`))
  assert.ok(!writes[1].args.some(arg=>arg.startsWith('sha=')))
  const data = writes[1].args.find(arg=>arg.startsWith('content=')).slice(8)
  assert.deepEqual(JSON.parse(Buffer.from(data,'base64')),{'Team/App':{category:'Tools',id:'repo42'}})
  assert.ok(writes[2].args.some(arg=>arg.includes(`/compare/main...${branch}?expand=1`)))
})
test('handles edits, write conflicts and rejections',async()=>{
  const duplicate = await simulate({files:[{name:'team~app.json'}]})
  assert.deepEqual(duplicate.map(w=>w.args[1]),['POST','PATCH'])
  assert.deepEqual(await simulate({edited:true}),[])
  assert.deepEqual((await simulate({conflict:true})).map(w=>w.args[1]),['POST','POST'])
  const rejected = await simulate({text:body.replace('github.com','example.org')})
  assert.deepEqual(rejected.map(w=>w.args[1]),['POST','PATCH'])
  assert.ok(rejected[1].args.includes('state_reason=not_planned'))
})
