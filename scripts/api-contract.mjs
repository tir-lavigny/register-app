import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const CONFIG_PATH = fileURLToPath(
    new URL('../orval.config.ts', import.meta.url)
)
const REPOSITORY = 'https://github.com/tir-lavigny/tir-lavigny.git'
const SPEC_URL = (ref) =>
    `https://raw.githubusercontent.com/tir-lavigny/tir-lavigny/${ref}/openapi.json`
const REF_PATTERN = /const OPENAPI_REF = '([0-9a-f]{40})'/

export function currentRef() {
    const match = readFileSync(CONFIG_PATH, 'utf8').match(REF_PATTERN)

    if (!match) {
        throw new Error('OPENAPI_REF not found in orval.config.ts')
    }

    return match[1]
}

export function latestRef(branch = 'main') {
    return execFileSync(
        'git',
        ['ls-remote', REPOSITORY, `refs/heads/${branch}`],
        { encoding: 'utf8' }
    )
        .split(/\s+/)[0]
        .trim()
}

export async function readSpec(ref) {
    const response = await fetch(SPEC_URL(ref))

    if (!response.ok) {
        throw new Error(`Could not read OpenAPI contract at ${ref}`)
    }

    return JSON.stringify(JSON.parse(await response.text()))
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const args = process.argv.slice(2)
    const branchIndex = args.indexOf('--server-branch')
    const serverBranch = branchIndex === -1 ? 'main' : args[branchIndex + 1]

    if (!serverBranch) {
        throw new Error('--server-branch requires a branch name')
    }

    const current = currentRef()
    const latest = latestRef(serverBranch)
    const latestSpec = await readSpec(latest)
    const pinnedSpec = await readSpec(current).catch(() => null)
    const stale = pinnedSpec !== latestSpec

    if (args.includes('--json')) {
        console.log(
            JSON.stringify({ current, latest, stale, branch: serverBranch })
        )
    } else if (args.includes('--check')) {
        console.log(`pinned ${current}`)
        console.log(`latest ${serverBranch} ${latest}`)

        if (stale) {
            process.exitCode = 1
        }
    } else {
        if (current !== latest) {
            const config = readFileSync(CONFIG_PATH, 'utf8')
            writeFileSync(
                CONFIG_PATH,
                config.replace(REF_PATTERN, `const OPENAPI_REF = '${latest}'`)
            )
            console.log(`Updated OPENAPI_REF from ${current} to ${latest}`)
        } else {
            console.log(`OPENAPI_REF is current at ${current}`)
        }

        if (stale) {
            console.log('The OpenAPI contract changed. Regenerate the client.')
        }
    }
}
