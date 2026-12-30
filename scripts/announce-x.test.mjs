import test from 'node:test'
import assert from 'node:assert/strict'
import { announcements, publishQueue } from './announce-x.mjs'

const rows = [
  {repo:'Org/Old',added:99},{repo:'Org/A',added:101},{repo:'org/a',added:101},
  {repo:'Org/B',added:102},{repo:'Org/C',added:103}
]

test('announcements only contain newly listed repositories and safe first-party links',()=>{
  const queue = announcements(rows,100000)
  assert.deepEqual(queue.map(p=>p.repo),['org/a','Org/B','Org/C'])
  assert.equal(queue[0].text,'New on BloodFolio: org/a\n\nhttps://bloodfolio.com/projects/org/a/')
  assert.throws(()=>announcements([{repo:'Org/..',added:101}],100000))
  assert.throws(()=>announcements(rows,NaN))
})

test('a live check is required and a reserved or ambiguous post is never retried',async()=>{
  const queue = announcements(rows,100000)
  const ledger = new Set([queue[0].id])
  const sent = []
  const io = {
    check: async()=>{},
    async reserve({id}) {
      if (ledger.has(id)) return false
      ledger.add(id)
      return true
    },
    async send({repo}) {
      sent.push(repo)
      if (repo==='Org/B') throw Error('Connection lost')
      return '123'
    },
    confirm: async()=>{}
  }
  await assert.rejects(publishQueue(queue,io),/reservation .* retained/)
  assert.equal(await publishQueue(queue,io),1)
  assert.deepEqual(sent,['Org/B','Org/C'])
  await assert.rejects(publishQueue(queue,{...io,check:async()=>{throw Error('Not deployed')}}),/Not deployed/)
})
