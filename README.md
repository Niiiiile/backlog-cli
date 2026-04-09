# backlog-cli

[Nulab Backlog](https://backlog.com/) の課題・プロジェクトをターミナルから操作する CLI ツールです。

## 特徴

- 課題の一覧取得・詳細確認・作成・更新・削除・コメント操作
- プロジェクト一覧取得・詳細確認
- 複数スペースを「プロファイル」で管理
- 認証情報はフラグ / プロファイル / 環境変数の優先順位で解決

## インストール

```bash
npm install -g @niiiiiiile/iw-backlog-cli
```

### npx で直接実行（インストール不要）

```bash
npx @niiiiiiile/iw-backlog-cli --help
npx @niiiiiiile/iw-backlog-cli issue list
```

### ソースから実行（開発用）

```bash
git clone https://github.com/niiiiiiile/backlog-cli.git
cd backlog-cli
npm install
npm run dev -- --help
```

## セットアップ

### プロファイルを登録する（推奨）

```bash
backlog profile add work \
  --url https://yourspace.backlog.com \
  --api-key YOUR_API_KEY \
  --project-key MYPROJECT
```

初回登録したプロファイルは自動でデフォルトになります。

### 環境変数で設定する

`.env.example` を参考に環境変数を設定することもできます。

```bash
export BACKLOG_BASE_URL=https://yourspace.backlog.com
export BACKLOG_API_KEY=your_api_key_here
export BACKLOG_PROJECT_KEY=MYPROJECT
```

## コマンド一覧

### `backlog issue` — 課題操作

| サブコマンド | 説明 |
|---|---|
| `list` | 課題の一覧を取得（キーワード・ステータス・担当者でフィルタ可） |
| `get <issueIdOrKey>` | 課題の詳細を取得 |
| `add` | 課題を作成 |
| `update <issueIdOrKey>` | 課題を更新（ステータス変更・コメント追加など） |
| `delete <issueIdOrKey>` | 課題を削除 |
| `comments <issueIdOrKey>` | コメント一覧を取得 |
| `comment-add <issueIdOrKey> <content>` | コメントを追加 |

```bash
# 最新20件を取得
backlog issue list

# キーワード検索
backlog issue list --keyword バグ

# 未対応・処理中のみ
backlog issue list --status-id 1,2

# 課題の詳細
backlog issue get PROJ-123

# 課題を作成
backlog issue add --summary "画面表示のバグ" --issue-type-id 2 --priority-id 2

# ステータスを完了に変更しコメントを追加
backlog issue update PROJ-123 --status-id 4 --comment "対応完了"

# コメント一覧
backlog issue comments PROJ-123
```

### `backlog project` — プロジェクト操作

| サブコマンド | 説明 |
|---|---|
| `list` | 参加しているプロジェクトの一覧を取得 |
| `get <projectIdOrKey>` | プロジェクトの詳細を取得 |

```bash
backlog project list
backlog project get MYPROJECT
```

### `backlog profile` — プロファイル管理

| サブコマンド | 説明 |
|---|---|
| `list` | 登録済みプロファイルの一覧を表示 |
| `add <name>` | プロファイルを追加・更新 |
| `remove <name>` | プロファイルを削除 |
| `use <name>` | デフォルトプロファイルを変更 |

```bash
# プロファイル一覧
backlog profile list

# 複数スペースを管理
backlog profile add personal --url https://myspace.backlog.jp --api-key KEY2 --project-key MYPROJ

# 別プロファイルを使う
backlog issue list --profile personal
```

## 認証情報の優先順位

1. コマンドフラグ（`--url`, `--api-key`, `--project-key`）
2. 設定ファイルのプロファイル（`--profile` または default）
3. 環境変数（`BACKLOG_BASE_URL`, `BACKLOG_API_KEY`, `BACKLOG_PROJECT_KEY`）

## 要件

- Node.js >= 20.0.0

## ライセンス

MIT
