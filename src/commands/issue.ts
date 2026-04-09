import { Cli, z } from 'incur'
import { createClient } from '../client.js'
import { resolveCredentials } from '../config.js'
import { authOptions } from '../shared.js'

interface BacklogUser {
  id: number
  userId: string
  name: string
}

interface BacklogIssueType {
  id: number
  name: string
  color: string
}

interface BacklogPriority {
  id: number
  name: string
}

interface BacklogStatus {
  id: number
  name: string
}

interface BacklogIssue {
  id: number
  projectId: number
  issueKey: string
  keyId: number
  issueType: BacklogIssueType
  summary: string
  description: string | null
  status: BacklogStatus
  priority: BacklogPriority
  assignee: BacklogUser | null
  startDate: string | null
  dueDate: string | null
  estimatedHours: number | null
  actualHours: number | null
  created: string
  updated: string
  createdUser: BacklogUser
  updatedUser: BacklogUser
}

interface BacklogComment {
  id: number
  content: string
  created: string
  updated: string
  createdUser: BacklogUser
}

interface BacklogProject {
  id: number
  projectKey: string
}

async function resolveProjectId(
  client: ReturnType<typeof createClient>,
  projectKey: string,
): Promise<number> {
  const project = await client.get<BacklogProject>(`/projects/${projectKey}`)
  return project.id
}

function parseIds(value: string | undefined): number[] | undefined {
  if (!value) return undefined
  return value
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => !Number.isNaN(n))
}

function formatIssue(issue: BacklogIssue) {
  return {
    key: issue.issueKey,
    summary: issue.summary,
    status: issue.status.name,
    priority: issue.priority.name,
    issueType: issue.issueType.name,
    assignee: issue.assignee?.name ?? null,
    dueDate: issue.dueDate ?? null,
    created: issue.created,
    updated: issue.updated,
  }
}

export const issueCli = Cli.create('issue', {
  description: '課題操作',
})

issueCli.command('list', {
  description: '課題の一覧を取得',
  options: z.object({
    keyword: z.string().optional().describe('キーワード検索'),
    statusId: z
      .string()
      .optional()
      .describe('ステータス ID（カンマ区切り）例: 1,2 (1=未対応,2=処理中,3=処理済み,4=完了)'),
    assigneeId: z.string().optional().describe('担当者ユーザー ID（カンマ区切り）'),
    count: z.coerce.number().default(20).describe('取得件数（1〜100）'),
    offset: z.coerce.number().default(0).describe('オフセット'),
    sort: z
      .enum(['created', 'updated', 'status', 'priority', 'dueDate', 'summary'])
      .optional()
      .describe('ソートフィールド'),
    order: z.enum(['asc', 'desc']).default('desc').describe('ソート順'),
    ...authOptions.shape,
  }),
  examples: [
    { description: 'デフォルトプロジェクトの課題一覧（最新20件）' },
    { options: { keyword: 'バグ' }, description: 'キーワード "バグ" で検索' },
    { options: { statusId: '1,2' }, description: '未対応・処理中の課題のみ' },
    { options: { count: 50, sort: 'dueDate', order: 'asc' }, description: '期限日順で50件取得' },
    { options: { profile: 'work' }, description: '別プロファイルで取得' },
  ],
  async run(c) {
    const creds = resolveCredentials(c.options)
    const client = createClient(creds.baseUrl, creds.apiKey)
    const projectId = await resolveProjectId(client, creds.projectKey)

    const params: Record<string, unknown> = {
      projectId: [projectId],
      count: c.options.count,
      offset: c.options.offset,
      order: c.options.order,
    }
    if (c.options.keyword) params.keyword = c.options.keyword
    if (c.options.statusId) params.statusId = parseIds(c.options.statusId)
    if (c.options.assigneeId) params.assigneeId = parseIds(c.options.assigneeId)
    if (c.options.sort) params.sort = c.options.sort

    const issues = await client.get<BacklogIssue[]>('/issues', params)
    return {
      count: issues.length,
      issues: issues.map(formatIssue),
    }
  },
})

issueCli.command('get', {
  description: '課題の詳細を取得',
  args: z.object({
    issueIdOrKey: z.string().describe('課題 ID または課題キー（例: PROJ-123）'),
  }),
  options: authOptions,
  examples: [
    { args: { issueIdOrKey: 'PROJ-123' }, description: '課題キーで詳細取得' },
    { args: { issueIdOrKey: '123456' }, description: '課題 ID で詳細取得' },
  ],
  async run(c) {
    const creds = resolveCredentials(c.options)
    const client = createClient(creds.baseUrl, creds.apiKey)
    const issue = await client.get<BacklogIssue>(`/issues/${c.args.issueIdOrKey}`)
    return {
      key: issue.issueKey,
      summary: issue.summary,
      description: issue.description ?? '',
      status: issue.status.name,
      priority: issue.priority.name,
      issueType: issue.issueType.name,
      assignee: issue.assignee?.name ?? null,
      startDate: issue.startDate ?? null,
      dueDate: issue.dueDate ?? null,
      estimatedHours: issue.estimatedHours ?? null,
      actualHours: issue.actualHours ?? null,
      created: issue.created,
      updated: issue.updated,
    }
  },
})

issueCli.command('add', {
  description: '課題を作成',
  options: z.object({
    summary: z.string().describe('課題の件名'),
    issueTypeId: z.coerce.number().describe('課題種別 ID'),
    priorityId: z.coerce.number().describe('優先度 ID（2=高,3=中,4=低）'),
    description: z.string().optional().describe('課題の詳細'),
    assigneeId: z.coerce.number().optional().describe('担当者のユーザー ID'),
    startDate: z.string().optional().describe('開始日（yyyy-MM-dd）'),
    dueDate: z.string().optional().describe('期限日（yyyy-MM-dd）'),
    estimatedHours: z.coerce.number().optional().describe('予定時間'),
    parentIssueId: z.coerce.number().optional().describe('親課題 ID'),
    ...authOptions.shape,
  }),
  examples: [
    {
      options: { summary: '画面表示のバグ', issueTypeId: 2, priorityId: 2 },
      description: '最小構成で課題を作成（件名・種別・優先度）',
    },
    {
      options: {
        summary: '新機能の実装',
        issueTypeId: 1,
        priorityId: 3,
        description: '詳細な説明',
        dueDate: '2026-04-30',
        estimatedHours: 8,
      },
      description: '詳細情報を含めて課題を作成',
    },
  ],
  async run(c) {
    const creds = resolveCredentials(c.options)
    const client = createClient(creds.baseUrl, creds.apiKey)
    const projectId = await resolveProjectId(client, creds.projectKey)

    const body: Record<string, unknown> = {
      projectId,
      summary: c.options.summary,
      issueTypeId: c.options.issueTypeId,
      priorityId: c.options.priorityId,
    }
    if (c.options.description) body.description = c.options.description
    if (c.options.assigneeId) body.assigneeId = c.options.assigneeId
    if (c.options.startDate) body.startDate = c.options.startDate
    if (c.options.dueDate) body.dueDate = c.options.dueDate
    if (c.options.estimatedHours) body.estimatedHours = c.options.estimatedHours
    if (c.options.parentIssueId) body.parentIssueId = c.options.parentIssueId

    const issue = await client.post<BacklogIssue>('/issues', body)
    return c.ok(
      {
        key: issue.issueKey,
        summary: issue.summary,
        status: issue.status.name,
        priority: issue.priority.name,
      },
      { cta: { commands: [`backlog issue get ${issue.issueKey}`] } },
    )
  },
})

issueCli.command('update', {
  description: '課題を更新',
  args: z.object({
    issueIdOrKey: z.string().describe('課題 ID または課題キー（例: PROJ-123）'),
  }),
  options: z.object({
    summary: z.string().optional().describe('課題の件名'),
    description: z.string().optional().describe('課題の詳細'),
    statusId: z.coerce
      .number()
      .optional()
      .describe('ステータス ID（1=未対応,2=処理中,3=処理済み,4=完了）'),
    priorityId: z.coerce.number().optional().describe('優先度 ID（2=高,3=中,4=低）'),
    assigneeId: z.coerce.number().optional().describe('担当者のユーザー ID'),
    startDate: z.string().optional().describe('開始日（yyyy-MM-dd）'),
    dueDate: z.string().optional().describe('期限日（yyyy-MM-dd）'),
    estimatedHours: z.coerce.number().optional().describe('予定時間'),
    actualHours: z.coerce.number().optional().describe('実績時間'),
    comment: z.string().optional().describe('更新時のコメント'),
    ...authOptions.shape,
  }),
  examples: [
    { args: { issueIdOrKey: 'PROJ-123' }, options: { statusId: 2 }, description: 'ステータスを処理中に変更' },
    { args: { issueIdOrKey: 'PROJ-123' }, options: { statusId: 4, comment: '対応完了' }, description: 'ステータスを完了にしてコメント追加' },
    { args: { issueIdOrKey: 'PROJ-123' }, options: { summary: '新しいタイトル', dueDate: '2026-05-01' }, description: '件名と期限日を更新' },
  ],
  async run(c) {
    const creds = resolveCredentials(c.options)
    const client = createClient(creds.baseUrl, creds.apiKey)

    const body: Record<string, unknown> = {}
    if (c.options.summary) body.summary = c.options.summary
    if (c.options.description) body.description = c.options.description
    if (c.options.statusId) body.statusId = c.options.statusId
    if (c.options.priorityId) body.priorityId = c.options.priorityId
    if (c.options.assigneeId) body.assigneeId = c.options.assigneeId
    if (c.options.startDate) body.startDate = c.options.startDate
    if (c.options.dueDate) body.dueDate = c.options.dueDate
    if (c.options.estimatedHours !== undefined) body.estimatedHours = c.options.estimatedHours
    if (c.options.actualHours !== undefined) body.actualHours = c.options.actualHours
    if (c.options.comment) body.comment = c.options.comment

    const issue = await client.patch<BacklogIssue>(`/issues/${c.args.issueIdOrKey}`, body)
    return {
      key: issue.issueKey,
      summary: issue.summary,
      status: issue.status.name,
      updated: issue.updated,
    }
  },
})

issueCli.command('delete', {
  description: '課題を削除',
  args: z.object({
    issueIdOrKey: z.string().describe('課題 ID または課題キー（例: PROJ-123）'),
  }),
  options: authOptions,
  examples: [
    { args: { issueIdOrKey: 'PROJ-123' }, description: '課題を完全削除（取り消し不可）' },
  ],
  async run(c) {
    const creds = resolveCredentials(c.options)
    const client = createClient(creds.baseUrl, creds.apiKey)
    const issue = await client.delete<BacklogIssue>(`/issues/${c.args.issueIdOrKey}`)
    return { deleted: issue.issueKey }
  },
})

issueCli.command('comments', {
  description: '課題のコメント一覧を取得',
  args: z.object({
    issueIdOrKey: z.string().describe('課題 ID または課題キー（例: PROJ-123）'),
  }),
  options: z.object({
    count: z.coerce.number().default(20).describe('取得件数（1〜200）'),
    minId: z.coerce.number().optional().describe('最小コメント ID（この ID より大きいコメントを取得）'),
    maxId: z.coerce.number().optional().describe('最大コメント ID（この ID より小さいコメントを取得）'),
    order: z.enum(['asc', 'desc']).default('asc').describe('ソート順'),
    ...authOptions.shape,
  }),
  examples: [
    { args: { issueIdOrKey: 'PROJ-123' }, description: '課題のコメントを時系列順で取得' },
    { args: { issueIdOrKey: 'PROJ-123' }, options: { order: 'desc' }, description: '最新コメントから取得' },
  ],
  async run(c) {
    const creds = resolveCredentials(c.options)
    const client = createClient(creds.baseUrl, creds.apiKey)
    const params: Record<string, unknown> = {
      count: c.options.count,
      order: c.options.order,
    }
    if (c.options.minId !== undefined) params.minId = c.options.minId
    if (c.options.maxId !== undefined) params.maxId = c.options.maxId
    const comments = await client.get<BacklogComment[]>(
      `/issues/${c.args.issueIdOrKey}/comments`,
      params,
    )
    return {
      count: comments.length,
      comments: comments.map((cm) => ({
        id: cm.id,
        content: cm.content,
        createdUser: cm.createdUser.name,
        created: cm.created,
        updated: cm.updated,
      })),
    }
  },
})

issueCli.command('comment-add', {
  description: '課題にコメントを追加',
  args: z.object({
    issueIdOrKey: z.string().describe('課題 ID または課題キー（例: PROJ-123）'),
    content: z.string().describe('コメント本文'),
  }),
  options: authOptions,
  examples: [
    { args: { issueIdOrKey: 'PROJ-123', content: '対応完了しました。確認をお願いします。' }, description: '課題にコメントを追加' },
  ],
  async run(c) {
    const creds = resolveCredentials(c.options)
    const client = createClient(creds.baseUrl, creds.apiKey)
    const comment = await client.post<BacklogComment>(
      `/issues/${c.args.issueIdOrKey}/comments`,
      { content: c.args.content },
    )
    return {
      id: comment.id,
      content: comment.content,
      created: comment.created,
    }
  },
})
