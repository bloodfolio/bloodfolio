import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

test('Blood keeps submitted identities separate from curated repositories', t=>{
  const cwd = mkdtempSync(join(tmpdir(),'bloodfolio-registry-'))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  mkdirSync(join(cwd,'listings'))
  const write = (name,value)=>writeFileSync(join(cwd,name),JSON.stringify(value))
  const run = ()=>spawnSync(resolve(process.platform==='win32'?'target/core.exe':'target/core'),['registry'],{cwd,encoding:'utf8'})
  write('projects.json',{'Team/App':'Tools'})
  write('moderation.json',{owners:[],repositories:[],ids:[]})
  assert.deepEqual(JSON.parse(run().stdout),{'Team/App':{category:'Tools',id:''}})
  const entry = {category:'Libraries',id:'repo1'}
  write('listings/team~lib.json',{'Team/Lib':entry})
  assert.deepEqual(JSON.parse(run().stdout)['Team/Lib'],entry)
  write('moderation.json',{owners:[],repositories:[],ids:['repo1']})
  assert.deepEqual(Object.keys(JSON.parse(run().stdout)),['Team/App'])
  write('moderation.json',{owners:[],repositories:[],ids:[]})
  write('listings/team~lib.json',{'Team/Lib':{...entry,id:''}})
  assert.notEqual(run().status,0)
  write('listings/team~lib.json',{'Team/Lib':entry})
  write('listings/team~app.json',{'team/app':{...entry,id:'repo2'}})
  assert.notEqual(run().status,0)
  write('projects.json',{})
  write('listings/team~app.json',{'team/app':entry})
  assert.notEqual(run().status,0)
})
