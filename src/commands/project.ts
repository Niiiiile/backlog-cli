import { Cli, z } from 'incur'
import { createClient } from '../client.js'
import { resolveCredentials } from '../config.js'
import { authOptions } from '../shared.js'

interface BacklogProject {
  id: number
  projectKey: string
  name: string
  chartEnabled: boolean
  useResolvedForChart: boolean
  subtaskingEnabled: boolean
  projectLeaderCanEditProjectLeader: boolean
  useWiki: boolean
  useFileSharing: boolean
  useWikiTreeView: boolean
  useSubversion: boolean
  useGit: boolean
  useOriginalImageSizeAtWiki: boolean
  textFormattingRule: string
  archived: boolean
  displayOrder: number
  useDevAttributes: boolean
}

export const projectCli = Cli.create('project', {
  description: 'プロジェクト操作',
})

projectCli.command('list', {
  description: '参加しているプロジェクトの一覧を取得',
  options: z.object({
    archived: z.boolean().optional().describe('アーカイブ済みプロジェクトのみ取得'),
    all: z.boolean().optional().describe('全プロジェクトを取得（管理者のみ）'),
    ...authOptions.shape,
  }),
  examples: [
    { description: 'アクティブなプロジェクト一覧' },
    { options: { archived: true }, description: 'アーカイブ済みプロジェクト一覧' },
  ],
  async run(c) {
    const creds = resolveCredentials(c.options)
    const client = createClient(creds.baseUrl, creds.apiKey)
    const params: Record<string, unknown> = {}
    if (c.options.archived !== undefined) params.archived = c.options.archived
    if (c.options.all !== undefined) params.all = c.options.all
    const projects = await client.get<BacklogProject[]>('/projects', params)
    return {
      count: projects.length,
      projects: projects.map((p) => ({
        id: p.id,
        key: p.projectKey,
        name: p.name,
        archived: p.archived,
      })),
    }
  },
})

projectCli.command('get', {
  description: 'プロジェクトの詳細を取得',
  args: z.object({
    projectIdOrKey: z.string().describe('プロジェクト ID またはプロジェクトキー'),
  }),
  options: authOptions,
  examples: [
    { args: { projectIdOrKey: 'MYPROJECT' }, description: 'プロジェクトキーで詳細取得' },
  ],
  async run(c) {
    const creds = resolveCredentials(c.options)
    const client = createClient(creds.baseUrl, creds.apiKey)
    const project = await client.get<BacklogProject>(`/projects/${c.args.projectIdOrKey}`)
    return {
      id: project.id,
      key: project.projectKey,
      name: project.name,
      archived: project.archived,
      useWiki: project.useWiki,
      useGit: project.useGit,
      textFormattingRule: project.textFormattingRule,
    }
  },
})
