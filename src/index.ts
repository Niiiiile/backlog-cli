#!/usr/bin/env node
import { Cli } from 'incur'
import { issueCli } from './commands/issue.js'
import { profileCli } from './commands/profile.js'
import { projectCli } from './commands/project.js'

const cli = Cli.create('backlog', {
  version: '0.1.0',
  description: 'Backlog API CLI — 課題・プロジェクト管理',
})

cli.command(issueCli).command(projectCli).command(profileCli).serve()

export default cli
