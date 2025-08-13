# MCP Playwright Server

Playwright を操作する Model Context Protocol (MCP) サーバー実装。

## セットアップ

```bash
# 依存関係インストール
npm install

# ビルド
npm run build

# Playwright ブラウザインストール（初回のみ）
npx playwright install chromium
```

## ツール一覧

| ツール名 | 説明 | 引数 |
|---------|------|------|
| `open_page` | 指定URLでページを開く | `url: string` |
| `navigate` | 現在のページで指定URLに遷移 | `url: string` |
| `click` | CSSセレクタで要素をクリック | `selector: string` |
| `fill` | フォームフィールドに文字列入力 | `selector: string`, `value: string` |
| `wait_for` | 要素が特定の状態になるまで待機 | `selector: string`, `state?: "attached"\|"detached"\|"visible"\|"hidden"`, `timeoutMs?: number` |
| `get_text` | 要素のテキスト内容を取得 | `selector: string` |
| `screenshot` | スクリーンショットを撮影 | `path?: string` |
| `health` | ブラウザの健全性チェック | なし |

## 返り値例

### 成功時
```json
{
  "success": true,
  "url": "https://example.com"
}
```

### エラー時
```json
{
  "success": false,
  "error": "Element not found: #submit-button"
}
```

### screenshot（Base64返却時）
```json
{
  "success": true,
  "dataUrl": "data:image/png;base64,iVBORw0KGgo..."
}
```

## スモークテスト

依存関係と基本動作を確認：

```bash
npm run smoke
```

成功時は `.tmp/smoke.png` にスクリーンショットが保存されます。

## MCP 統合

### Claude Desktop / Cursor での利用

1. `mcp.json` をプロジェクトルートに配置（既に作成済み）

2. Claude Desktop の場合:
   - 設定 → Developer → MCP Servers
   - Add Server → Local Server
   - `mcp.json` のパスを指定

3. Cursor の場合:
   - Settings → MCP
   - Add MCP Server
   - `mcp.json` の内容をコピー

### mcp.json の内容

```json
{
  "mcpServers": {
    "playwright": {
      "command": "node",
      "args": ["./tools/mcp-playwright/dist/server.js", "--stdio"]
    }
  }
}
```

## 開発

```bash
# ウォッチモード
npm run dev

# 本番起動（MCPクライアント接続待機）
npm start
```

## トラブルシューティング

### ブラウザが起動しない
```bash
# Playwrightブラウザを再インストール
npx playwright install chromium --with-deps
```

### スモークテストが失敗する
- ネットワーク接続を確認
- プロキシ設定を確認
- `PLAYWRIGHT_BROWSERS_PATH` 環境変数をクリア

## ライセンス

ISC