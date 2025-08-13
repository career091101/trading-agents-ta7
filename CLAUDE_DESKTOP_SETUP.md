# Claude Desktop MCP Playwright設定ガイド

## 自動設定スクリプト（推奨）

以下のコマンドを実行して自動設定:

```bash
# 設定ファイルのバックアップ
cp ~/Library/Application\ Support/Claude/claude_desktop_config.json \
   ~/Library/Application\ Support/Claude/claude_desktop_config.json.backup 2>/dev/null || true

# 設定ファイルが存在しない場合は新規作成
if [ ! -f ~/Library/Application\ Support/Claude/claude_desktop_config.json ]; then
  echo '{"mcpServers":{}}' > ~/Library/Application\ Support/Claude/claude_desktop_config.json
fi

# jqを使用して設定追加（jqがインストールされている場合）
if command -v jq &> /dev/null; then
  jq '.mcpServers.playwright = {
    "command": "node",
    "args": ["/Users/y_sato/Downloads/curosr/TA7/tools/mcp-playwright/dist/server.js", "--stdio"]
  }' ~/Library/Application\ Support/Claude/claude_desktop_config.json > /tmp/claude_config.json && \
  mv /tmp/claude_config.json ~/Library/Application\ Support/Claude/claude_desktop_config.json
  echo "✅ 設定完了！Claude Desktopを再起動してください。"
else
  echo "⚠️ jqがインストールされていません。手動設定を行ってください。"
fi
```

## 手動設定手順

### ステップ1: Claude Desktop設定画面を開く

1. Claude Desktopを起動
2. メニューバー → `Claude` → `Settings` (または `⌘+,`)
3. `Developer` タブを選択
4. `Edit Config` ボタンをクリック

### ステップ2: 設定ファイルを編集

設定ファイルに以下の内容を追加（既存の設定がある場合はマージ）:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "node",
      "args": [
        "/Users/y_sato/Downloads/curosr/TA7/tools/mcp-playwright/dist/server.js",
        "--stdio"
      ]
    }
  }
}
```

### ステップ3: Claude Desktopを再起動

1. Claude Desktopを完全に終了（`⌘+Q`）
2. Claude Desktopを再起動

## 動作確認

1. 新しいチャットを開始
2. 以下のようなプロンプトを入力:
   ```
   Playwrightツールを使って https://example.com を開いてスクリーンショットを撮ってください
   ```

3. 利用可能なツール:
   - `open_page`: URLを開く
   - `navigate`: ページ遷移
   - `click`: 要素クリック
   - `fill`: フォーム入力
   - `wait_for`: 要素待機
   - `get_text`: テキスト取得
   - `screenshot`: スクリーンショット
   - `health`: 健全性チェック

## トラブルシューティング

### エラー: "MCP server playwright disconnected"

```bash
# Node.jsのバージョン確認
node --version  # v18以上が必要

# サーバーの手動テスト
cd /Users/y_sato/Downloads/curosr/TA7/tools/mcp-playwright
npm start  # Ctrl+Cで終了
```

### エラー: "Command not found: node"

```bash
# Node.jsのパスを確認
which node

# 見つかったパスで設定を更新（例: /usr/local/bin/node）
# "command": "/usr/local/bin/node" に変更
```

### Playwrightブラウザが見つからない

```bash
cd /Users/y_sato/Downloads/curosr/TA7/tools/mcp-playwright
npx playwright install chromium
```

## 設定ファイルの場所

- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux**: `~/.config/Claude/claude_desktop_config.json`

## 注意事項

- Node.js v18以上が必要
- Playwrightのブラウザがインストール済みである必要がある
- 設定変更後はClaude Desktopの再起動が必要