#!/usr/bin/env node
import { Cli } from 'incur'
import { issueCli } from './commands/issue.js'
import { profileCli } from './commands/profile.js'
import { projectCli } from './commands/project.js'
import { runSetup, setupOptions } from './commands/setup.js'
import { loadWhoami } from './commands/whoami.js'
import { authOptions } from './shared.js'

const cli = Cli.create('backlog', {
  version: '0.1.0',
  description: 'Backlog API CLI — setup/profile、課題・プロジェクト管理',
})

cli
  .command('setup', {
    description: '初回セットアップ向けにプロファイルを保存',
    options: setupOptions,
    run(c) {
      return runSetup(c.options)
    },
  })
  .command('whoami', {
    description: '認証ユーザー情報を取得',
    options: authOptions,
    async run(c) {
      return loadWhoami(c.options)
    },
  })
  .command(issueCli)
  .command(projectCli)
  .command(profileCli)
  .serve()

export default cli
