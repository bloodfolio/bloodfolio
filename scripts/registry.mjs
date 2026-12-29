import { execFileSync } from 'node:child_process'

const core = process.platform==='win32' ? './target/core.exe' : './target/core'

export function registry() {
  return JSON.parse(execFileSync(core,['registry'],{encoding:'utf8'}))
}

export function decide(repo,names,info={},category='') {
  const input = JSON.stringify({repo,names,id:info.node_id||'',topics:(info.topics||[]).join(' '),description:info.description||'',category})
  return execFileSync(core,['review'],{encoding:'utf8',input}).trim()
}
