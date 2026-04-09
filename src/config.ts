import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export interface Profile {
  baseUrl: string
  projectKey: string
  apiKey: string
}

export interface Config {
  default?: string
  profiles: Record<string, Profile>
}

export interface Credentials {
  baseUrl: string
  projectKey: string
  apiKey: string
}

export interface ResolveOptions {
  profile?: string
  url?: string
  apiKey?: string
  projectKey?: string
}

const CONFIG_PATH = join(homedir(), '.config', 'backlog-cli', 'config.json')

export function readConfig(): Config {
  if (!existsSync(CONFIG_PATH)) return { profiles: {} }
  try {
    return JSON.parse(readFileSync(CONFIG_PATH, 'utf-8')) as Config
  } catch {
    return { profiles: {} }
  }
}

export function writeConfig(config: Config): void {
  mkdirSync(dirname(CONFIG_PATH), { recursive: true })
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n')
}

/**
 * 認証情報を以下の優先順位で解決する:
 * 1. コマンドフラグ (--url / --api-key / --project-key)
 * 2. 設定ファイルのプロファイル (--profile または default)
 * 3. 環境変数 (BACKLOG_BASE_URL / BACKLOG_API_KEY / BACKLOG_PROJECT_KEY)
 */
export function resolveCredentials(opts: ResolveOptions): Credentials {
  const config = readConfig()
  const profileName = opts.profile ?? config.default
  const profileData = profileName ? config.profiles[profileName] : undefined

  const baseUrl = opts.url ?? profileData?.baseUrl ?? process.env.BACKLOG_BASE_URL
  const apiKey = opts.apiKey ?? profileData?.apiKey ?? process.env.BACKLOG_API_KEY
  const projectKey =
    opts.projectKey ?? profileData?.projectKey ?? process.env.BACKLOG_PROJECT_KEY

  if (!baseUrl)
    throw new Error(
      'Backlog URL が未設定です。--url フラグ、プロファイル、または BACKLOG_BASE_URL 環境変数を設定してください。',
    )
  if (!apiKey)
    throw new Error(
      'API キーが未設定です。--api-key フラグ、プロファイル、または BACKLOG_API_KEY 環境変数を設定してください。',
    )
  if (!projectKey)
    throw new Error(
      'プロジェクトキーが未設定です。--project-key フラグ、プロファイル、または BACKLOG_PROJECT_KEY 環境変数を設定してください。',
    )

  return { baseUrl: baseUrl.replace(/\/$/, ''), apiKey, projectKey }
}
