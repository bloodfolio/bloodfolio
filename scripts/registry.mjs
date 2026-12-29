import { readFileSync, readdirSync } from 'node:fs'

export function registry() {
  const read = file => JSON.parse(readFileSync(file,'utf8'))
  return Object.assign({}, ...readdirSync('listings').filter(file=>file.endsWith('.json'))
    .map(file=>read(`listings/${file}`)), read('projects.json'))
}
