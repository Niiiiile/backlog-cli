import { z } from 'incur'
import { readConfig, writeConfig } from '../config.js'

const DEFAULT_PROFILE_NAME = 'default'

export const setupOptions = z.object({
  profile: z
    .string()
    .optional()
    .describe(`保存先プロファイル名（省略時: ${DEFAULT_PROFILE_NAME}）`),
  url: z.string().describe('Backlog スペース URL（例: https://yourspace.backlog.com）'),
  apiKey: z.string().describe('Backlog API キー'),
  projectKey: z.string().describe('デフォルトプロジェクトキー（例: MYPROJECT）'),
  default: z.boolean().optional().describe('このプロファイルをデフォルトに設定'),
})

export function runSetup(options: z.infer<typeof setupOptions>) {
  const config = readConfig()
  const name = options.profile ?? DEFAULT_PROFILE_NAME
  config.profiles[name] = {
    baseUrl: options.url.replace(/\/$/, ''),
    apiKey: options.apiKey,
    projectKey: options.projectKey,
  }
  const isFirst = Object.keys(config.profiles).length === 1
  if (options.default || isFirst || !config.default) {
    config.default = name
  }
  writeConfig(config)
  return {
    saved: name,
    isDefault: config.default === name,
    hint: '接続確認は `backlog whoami` を実行してください',
  }
}
