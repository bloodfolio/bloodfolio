import test from 'node:test'
import assert from 'node:assert/strict'
import { discover } from './discover.mjs'

const repo = 'bloodfolio/bloodfolio'
const item = name=>({full_name:name,node_id:`id-${name}`,topics:['blood'],description:'Example Blood library'})
const app = item('Team/App')
const search = items=>({items,total_count:items.length})
const issue = {number:8,user:{login:'github-actions[bot]'},state:'open',comments:1}
const blob = value=>({content:Buffer.from(value).toString('base64')})
function source(path) {
  if (path==='graphql') return {data:Object.fromEntries(Array.from({length:20},(_,i)=>[`r${i}`,{object:{byteSize:120}}]))}
  if (path.includes('/trees/')) return {tree:['package.blood','main.blood'].map(path=>({
    type:'blob',mode:'100644',size:400,path,sha:path}))}
  if (path.includes('/blobs/')) return blob(path.endsWith('package.blood') ?
    'Package { name: "app" }' : `namespace example\npub fn main() {}\n${'fn helper() {}\n'.repeat(16)}`)
  return {...item(path.slice(6)),visibility:'public'}
}

test('preview filters existing, repeated, archived and pending repositories, including untagged matches',async()=>{
  const items = [app,app,item(repo),item('a/listed'),item('a/pending'),{...item('a/old'),archived:true},
    {...item('a/fork'),fork:true},{...item('a/other'),topics:[]}]
  const request = (path,...args)=>{
    assert.ok(!args.includes('-X'))
    if (path.startsWith('search/')) return search(items)
    if (path.includes('/issues?')) return [[{...issue,user:{login:'user'},
      body:'### Public GitHub repository\r\n\r\nhttps://github.com/A/Pending.git\r\n'}]]
    return source(path)
  }
  const queue = await discover(repo,{'A/Listed':'Tools'},request)
  assert.deepEqual(queue.map(entry=>entry.title),['Project: Team/App','Project: a/other'])
  const closed = {...issue,...queue[0],state:'closed'}
  assert.deepEqual(await discover(repo,{},path=>path.startsWith('search/')?search([app]):[[closed]]),[])
})

test('unrelated projects with the blood topic do not generate issues',async()=>{
  const request = path=>{
    if (path.startsWith('search/')) return search([app])
    if (path==='graphql') return {data:{r0:{object:null}}}
    if (path.includes('/issues?')) return [[]]
    assert.fail('Unexpected request')
  }
  assert.deepEqual(await discover(repo,{},request,true),[])
})
test('bounded batch with a rotating creation window',async()=>{
  const request = path=>{
    if (path.includes('created')) return search(Array.from({length:12},(_,i)=>item(`a/project${i}`)))
    if (path.startsWith('search/')) return search([])
    if (path.includes('/issues?')) return [[]]
    return source(path)
  }
  assert.equal((await discover(repo,{},request)).length,3)
})

test('topic discovery runs the Blood checks and stages only a review branch',async()=>{
  const calls = []
  let created
  const request = (path,...args)=>{
    if (args[0]==='-X') {
      calls.push([path,...args])
      if (path.endsWith('/issues')) {
        created = {...issue,body:args.at(-1).slice(5)}
        return created
      }
      return {}
    }
    if (path.startsWith('search/')) return search([app])
    if (path.endsWith('/commits/main')) return {sha:'mainSHA'}
    if (path.includes('/contents/listings?')) return []
    if (path.includes('/contents/')) return {...blob('{}'),sha:'registrySHA'}
    if (path.endsWith('/8')) return created
    if (path.includes('/issues?') || path.endsWith('/comments')) return [[]]
    return source(path)
  }
  await discover(repo,{},request,true)
  assert.deepEqual(calls.map(call=>call[0].split('/').pop()),['issues','refs','team~app.json','comments'])
  assert.ok(calls[2].some(arg=>arg.startsWith('branch=submission/issue-8-')))
  assert.match(calls[3].at(-1),/Create a pull request/)
})
