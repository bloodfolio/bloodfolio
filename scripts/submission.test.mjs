import test from 'node:test'
import assert from 'node:assert/strict'
import { review } from './submission.mjs'

const body = '### Public GitHub repository\r\n\r\nhttps://github.com/Team/App.git\r\n\r\n### Category\r\nTools'
const get = path => path === 'repos/Team/App' ? {full_name:'Team/App', archived:true, size:0} :
  {tree:['package.blood','src/main.blood','readme.md'].map(path=>({path,type:'blob'}))}

test('recognizes source, ignores manifest and flags existing archived projects', async () => {
  const result = await review(body, ['team/app'], get)
  for (const text of ['Already listed','archived','candidates: 1']) assert.ok(result.includes(text))
})
test('rejects invalid URLs before making any requests', async () => {
  for (const url of ['https://example.com/Team/App','https://github.com/a/..','https://github.com/a/b?x=1']) {
    assert.match(await review(`### Public GitHub repository\n${url}`, [], assert.fail), /Enter a public/)
  }
})
test('distinguishes incomplete scans from missing source', async () => {
  for (const truncated of [true,false]) {
    const result = await review(body, [], path => path.includes('/trees/') ? {tree:[], truncated} : get(path))
    assert.match(result, truncated ? /incomplete/ : /No `.blood`/)
  }
})
