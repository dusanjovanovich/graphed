// Cloudflare, for the deploy scripts: the credentials, which the deploy
// workflows pass in from the repository's secrets, and the few API calls the
// deploy needs. The token goes only into a request's Authorization header
// and wrangler's environment, and nothing here prints it.
export const SECRETS = { token: 'CLOUDFLARE_API_TOKEN', account: 'CLOUDFLARE_ACCOUNT_ID' }
const API = 'https://api.cloudflare.com/client/v4'

// how to store a secret, prompting for its value so it never lands in the
// shell's history
export const addCommand = (entry) => `gh secret set ${SECRETS[entry]}`

// One credential from the environment, or undefined when it isn't there.
export function secret(entry, env = process.env) {
  const value = env[SECRETS[entry]]?.trim()
  return value === undefined || value === '' ? undefined : value
}

// Both credentials, or an error that says where the missing one comes from.
export function credentials(env = process.env) {
  const creds = { token: secret('token', env), account: secret('account', env) }
  for (const entry of ['token', 'account'])
    if (creds[entry] === undefined)
      throw new Error(
        `no ${SECRETS[entry]}: deploys run on GitHub, which passes it in from the repository's secrets (${addCommand(entry)})`,
      )
  return creds
}

// wrangler's environment: the credentials, and no usage data sent
export const wranglerEnv = ({ token, account }) => ({
  CLOUDFLARE_API_TOKEN: token,
  CLOUDFLARE_ACCOUNT_ID: account,
  WRANGLER_SEND_METRICS: 'false',
})

// One API call: { ok, status, result, error }. A network failure is an
// error result, not a throw.
async function call({ token }, path, init = {}) {
  try {
    const response = await fetch(`${API}${path}`, {
      ...init,
      // a hung connection fails the step in 30 seconds, not at the job's timeout
      signal: AbortSignal.timeout(30_000),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    })
    const body = await response.json().catch(() => ({}))
    const ok = response.ok && body.success !== false
    const error = ok ? undefined : (body.errors?.[0]?.message ?? `HTTP ${response.status}`)
    return { ok, status: response.status, result: body.result, error }
  } catch (cause) {
    return {
      ok: false,
      status: 0,
      result: undefined,
      error: `no answer from Cloudflare (${cause.message})`,
    }
  }
}

// The token's status and expiry: a token made under My Profile (a user's),
// else one the account owns.
export async function verifyToken(creds) {
  const user = await call(creds, '/user/tokens/verify')
  return user.ok ? user : call(creds, `/accounts/${creds.account}/tokens/verify`)
}

export const getProject = (creds, name) =>
  call(creds, `/accounts/${creds.account}/pages/projects/${encodeURIComponent(name)}`)

// A Direct Upload project (no Git) whose production branch is main.
export const createProject = (creds, name) =>
  call(creds, `/accounts/${creds.account}/pages/projects`, {
    method: 'POST',
    body: JSON.stringify({ name, production_branch: 'main' }),
  })
