import { createHash, randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { xToken } from './announce-x.mjs'

const redirect = process.env.X_REDIRECT_URI
if (!process.env.X_CLIENT_ID || !process.env.X_CLIENT_SECRET || !redirect) throw Error('Missing OAuth configuration')
const callback = new URL(redirect)
if (callback.origin!=='http://127.0.0.1:8765' || callback.search || callback.hash) {
  throw Error('Use http://127.0.0.1:8765/callback as the registered callback')
}
const verifier = randomBytes(32).toString('base64url')
const state = randomBytes(24).toString('base64url')
const url = new URL('https://x.com/i/oauth2/authorize')
url.search = new URLSearchParams({response_type:'code',client_id:process.env.X_CLIENT_ID,
  redirect_uri:redirect,scope:'tweet.read tweet.write users.read offline.access',state,
  code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'})
console.log(`Authorize @Bloodfolio in your browser:\n${url}\nNo local server is needed. The callback will not load.`)
const terminal = createInterface({input:process.stdin,output:process.stdout})
const returned = await terminal.question('Paste the callback URL from the browser address bar: ')
terminal.close()
const result = new URL(returned)
if (result.origin!==callback.origin || result.pathname!==callback.pathname ||
    result.searchParams.get('state')!==state || !result.searchParams.has('code')) throw Error('Invalid OAuth callback')
const {refresh_token} = await xToken({grant_type:'authorization_code',code:result.searchParams.get('code'),
  redirect_uri:redirect,code_verifier:verifier})
execFileSync('gh',['secret','set','X_REFRESH_TOKEN','--repo','bloodfolio/bloodfolio'],{
  input:refresh_token,stdio:['pipe','ignore','ignore']
})
console.log('Stored X_REFRESH_TOKEN in GitHub Actions. No post was sent.')
