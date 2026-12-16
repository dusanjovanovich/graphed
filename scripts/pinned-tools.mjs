// Programs the workflow lint runs that npm doesn't carry: actionlint and
// zizmor, each from its own project's GitHub release at a pinned version.
// The archive is downloaded once into node_modules/.cache, its SHA-256 is
// checked against the digest GitHub records for that release file on every
// use, and the program is unpacked from it afresh. A copy on the PATH is never
// used, so the Mac and CI run the same build.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { arch, platform } from 'node:os'
import { join } from 'node:path'

/** @typedef {'darwin-arm64' | 'darwin-x64' | 'linux-arm64' | 'linux-x64'} Target */
/**
 * @typedef {object} Tool
 * @property {string} version
 * @property {(machine: Target) => string} file  the release file's name
 * @property {(file: string) => string} url
 * @property {Record<Target, string>} sha256  GitHub's digest of each release file
 */

/** @type {Record<'actionlint' | 'zizmor', Tool>} */
export const TOOLS = {
  actionlint: {
    version: '1.7.12',
    file: (machine) => {
      const [os, cpu] = machine.split('-')
      return `actionlint_1.7.12_${os}_${cpu === 'x64' ? 'amd64' : cpu}.tar.gz`
    },
    url: (file) => `https://github.com/rhysd/actionlint/releases/download/v1.7.12/${file}`,
    sha256: {
      'darwin-arm64': 'aba9ced2dee8d27fecca3dc7feb1a7f9a52caefa1eb46f3271ea66b6e0e6953f',
      'darwin-x64': '5b44c3bc2255115c9b69e30efc0fecdf498fdb63c5d58e17084fd5f16324c644',
      'linux-arm64': '325e971b6ba9bfa504672e29be93c24981eeb1c07576d730e9f7c8805afff0c6',
      'linux-x64': '8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8',
    },
  },
  zizmor: {
    version: '1.33.1',
    file: (machine) => {
      const [os, cpu] = machine.split('-')
      const cpuName = cpu === 'x64' ? 'x86_64' : 'aarch64'
      return `zizmor-${cpuName}-${os === 'darwin' ? 'apple-darwin' : 'unknown-linux-gnu'}.tar.gz`
    },
    url: (file) => `https://github.com/zizmorcore/zizmor/releases/download/v1.33.1/${file}`,
    sha256: {
      'darwin-arm64': '68516d45723aac36e9c87c47d56e8418009fcb919c6ceb44514d85b9d0c1c011',
      'darwin-x64': '8b609d38243c6dd6ddd29bf93d02d886eb507383fe4735b1cde73e66e4de4f29',
      'linux-arm64': 'aa487c792a7cbbe86e4f8dccd3b66de33b3b51813c090aaa0842d7ea08a3fc35',
      'linux-x64': '3e6a301c7a820a2501915f5a9de8c0486da82bdec7965f068477538a98743d43',
    },
  },
}

/**
 * This machine's name in the tables above, or undefined where no build is pinned.
 * @returns {Target | undefined}
 */
export function target(os = platform(), cpu = arch()) {
  /** @type {Target[]} */
  const pinned = ['darwin-arm64', 'darwin-x64', 'linux-arm64', 'linux-x64']
  return pinned.find((name) => name === `${os}-${cpu}`)
}

/** @param {Uint8Array} bytes */
export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

/**
 * The path of a pinned tool's program, downloading its archive the first time.
 * @param {keyof typeof TOOLS} name
 * @param {string} root  the repository's root
 * @param {{ fetch?: typeof fetch, machine?: Target | undefined }} [options]
 * @returns {Promise<string>}
 */
export async function pinnedTool(name, root, options = {}) {
  const { fetch = globalThis.fetch } = options
  // an explicit undefined means "no pinned build", not "this machine"
  const machine = 'machine' in options ? options.machine : target()
  const tool = TOOLS[name]
  const expected = machine && tool.sha256[machine]
  if (!machine || !expected)
    throw new Error(`${name}: no pinned build for ${machine ?? platform()}`)
  const file = tool.file(machine)
  const dir = join(root, 'node_modules/.cache/graphed-tools', `${name}-${tool.version}`)
  const archive = join(dir, file)
  if (!existsSync(archive) || sha256(readFileSync(archive)) !== expected) {
    const response = await fetch(tool.url(file))
    if (!response.ok)
      throw new Error(`${name} ${tool.version}: ${response.status} from ${tool.url(file)}`)
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (sha256(bytes) !== expected) {
      throw new Error(
        `${name} ${tool.version}: the download isn't the pinned file (SHA-256 differs)`,
      )
    }
    mkdirSync(dir, { recursive: true })
    writeFileSync(archive, bytes)
  }
  // unpacked from the checked archive on every use, so a changed program can't linger
  const bin = join(dir, 'bin')
  rmSync(bin, { recursive: true, force: true })
  mkdirSync(bin)
  execFileSync('tar', ['-xzf', archive, '-C', bin, name])
  return join(bin, name)
}
