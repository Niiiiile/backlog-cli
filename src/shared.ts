import { z } from 'incur'

/** 全コマンド共通の認証オプション */
export const authOptions = z.object({
  profile: z.string().optional().describe('使用するプロファイル名'),
  url: z.string().optional().describe('Backlog スペース URL（上書き）'),
  apiKey: z.string().optional().describe('API キー（上書き）'),
  projectKey: z.string().optional().describe('プロジェクトキー（上書き）'),
})
