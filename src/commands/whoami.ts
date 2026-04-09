import { createClient } from '../client.js'
import { readConfig } from '../config.js'

interface BacklogMyself {
  id: number
  userId: string
  name: string
  mailAddress?: string
  lang?: string
}

export async function loadWhoami(opts: {
  profile?: string
  url?: string
  apiKey?: string
  projectKey?: string
}) {
  const config = readConfig()
  const profileName = opts.profile ?? config.default
  const profileData = profileName ? config.profiles[profileName] : undefined
  const baseUrl = opts.url ?? profileData?.baseUrl ?? process.env.BACKLOG_BASE_URL
  const apiKey = opts.apiKey ?? profileData?.apiKey ?? process.env.BACKLOG_API_KEY

  if (!baseUrl) {
    throw new Error(
      'Backlog URL が未設定です。--url フラグ、プロファイル、または BACKLOG_BASE_URL 環境変数を設定してください。',
    )
  }
  if (!apiKey) {
    throw new Error(
      'API キーが未設定です。--api-key フラグ、プロファイル、または BACKLOG_API_KEY 環境変数を設定してください。',
    )
  }

  const client = createClient(baseUrl.replace(/\/$/, ''), apiKey)
  const me = await client.get<BacklogMyself>('/users/myself')
  return {
    id: me.id,
    userId: me.userId,
    name: me.name,
    mailAddress: me.mailAddress ?? null,
    lang: me.lang ?? null,
    projectKey: opts.projectKey ?? profileData?.projectKey ?? process.env.BACKLOG_PROJECT_KEY ?? null,
  }
}
