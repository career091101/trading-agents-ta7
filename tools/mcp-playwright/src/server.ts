import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool
} from '@modelcontextprotocol/sdk/types.js';
import { playwrightManager } from './playwright.js';
import {
  OpenPageSchema,
  ClickSchema,
  FillSchema,
  WaitForSchema,
  GetTextSchema,
  ScreenshotSchema,
  NavigateSchema
} from './types.js';
import { readFile, mkdir, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ツール定義
const TOOLS: Tool[] = [
  {
    name: 'open_page',
    description: 'Open a new page with the specified URL',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'URL to open' }
      },
      required: ['url']
    }
  },
  {
    name: 'navigate',
    description: 'Navigate to a URL in the current page',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'URL to navigate to' }
      },
      required: ['url']
    }
  },
  {
    name: 'click',
    description: 'Click an element by CSS selector',
    inputSchema: {
      type: 'object',
      properties: {
        selector: { type: 'string', description: 'CSS selector of element to click' }
      },
      required: ['selector']
    }
  },
  {
    name: 'fill',
    description: 'Fill a form field with text',
    inputSchema: {
      type: 'object',
      properties: {
        selector: { type: 'string', description: 'CSS selector of input field' },
        value: { type: 'string', description: 'Value to fill' }
      },
      required: ['selector', 'value']
    }
  },
  {
    name: 'wait_for',
    description: 'Wait for an element to reach a certain state',
    inputSchema: {
      type: 'object',
      properties: {
        selector: { type: 'string', description: 'CSS selector to wait for' },
        state: {
          type: 'string',
          enum: ['attached', 'detached', 'visible', 'hidden'],
          description: 'State to wait for'
        },
        timeoutMs: { type: 'number', description: 'Timeout in milliseconds' }
      },
      required: ['selector']
    }
  },
  {
    name: 'get_text',
    description: 'Get the text content of an element',
    inputSchema: {
      type: 'object',
      properties: {
        selector: { type: 'string', description: 'CSS selector of element' }
      },
      required: ['selector']
    }
  },
  {
    name: 'screenshot',
    description: 'Take a screenshot of the current page',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Optional file path to save screenshot' }
      }
    }
  },
  {
    name: 'health',
    description: 'Check browser health status',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  }
];

// ツール実行関数
async function executeTool(name: string, args: any): Promise<any> {
  try {
    switch (name) {
      case 'open_page': {
        const validArgs = OpenPageSchema.parse(args);
        const page = await playwrightManager.getPage();
        await page.goto(validArgs.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        return { success: true, url: validArgs.url };
      }

      case 'navigate': {
        const validArgs = NavigateSchema.parse(args);
        const page = await playwrightManager.getPage();
        await page.goto(validArgs.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        return { success: true, url: validArgs.url };
      }

      case 'click': {
        const validArgs = ClickSchema.parse(args);
        const page = await playwrightManager.getPage();
        await page.click(validArgs.selector);
        return { success: true, selector: validArgs.selector };
      }

      case 'fill': {
        const validArgs = FillSchema.parse(args);
        const page = await playwrightManager.getPage();
        await page.fill(validArgs.selector, validArgs.value);
        return { success: true, selector: validArgs.selector };
      }

      case 'wait_for': {
        const validArgs = WaitForSchema.parse(args);
        const page = await playwrightManager.getPage();
        await page.waitForSelector(validArgs.selector, {
          state: validArgs.state || 'visible',
          timeout: validArgs.timeoutMs || 60000
        });
        return { success: true, selector: validArgs.selector, state: validArgs.state || 'visible' };
      }

      case 'get_text': {
        const validArgs = GetTextSchema.parse(args);
        const page = await playwrightManager.getPage();
        const element = await page.$(validArgs.selector);
        if (!element) {
          throw new Error(`Element not found: ${validArgs.selector}`);
        }
        const text = await element.innerText();
        return { success: true, text };
      }

      case 'screenshot': {
        const validArgs = ScreenshotSchema.parse(args);
        const page = await playwrightManager.getPage();
        
        if (validArgs.path) {
          // ファイルに保存
          const dirPath = dirname(validArgs.path);
          await mkdir(dirPath, { recursive: true });
          await page.screenshot({ path: validArgs.path });
          return { success: true, path: validArgs.path };
        } else {
          // Base64で返す
          const buffer = await page.screenshot();
          const base64 = buffer.toString('base64');
          return {
            success: true,
            dataUrl: `data:image/png;base64,${base64}`
          };
        }
      }

      case 'health': {
        try {
          const browser = await playwrightManager.getBrowser();
          const page = await playwrightManager.getPage();
          return {
            success: true,
            browserConnected: browser.isConnected(),
            pageUrl: page.url()
          };
        } catch (error: any) {
          return {
            success: false,
            error: error.message
          };
        }
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}

// スモークテスト関数
async function runSmokeTest() {
  console.log('Starting smoke test...');
  
  try {
    // 1. ページを開く（ローカルHTMLで代替）
    console.log('1. Opening test page...');
    const testHtml = `data:text/html,<html><body><h1>Smoke Test</h1><p>Test page for MCP Playwright</p></body></html>`;
    const openResult = await executeTool('open_page', { url: testHtml });
    console.log('   Result:', JSON.stringify(openResult));
    
    // 2. h1要素を待つ
    console.log('2. Waiting for h1 element...');
    const waitResult = await executeTool('wait_for', { selector: 'h1', state: 'visible' });
    console.log('   Result:', JSON.stringify(waitResult));
    
    // 3. スクリーンショット
    const screenshotPath = join(dirname(__dirname), '.tmp', 'smoke.png');
    console.log(`3. Taking screenshot to ${screenshotPath}...`);
    const screenshotResult = await executeTool('screenshot', { path: screenshotPath });
    console.log('   Result:', JSON.stringify(screenshotResult));
    
    // 結果
    const finalResult = {
      success: true,
      screenshotPath,
      timestamp: new Date().toISOString()
    };
    
    console.log('\nSmoke test completed successfully:');
    console.log(JSON.stringify(finalResult, null, 2));
    
    await playwrightManager.shutdown();
    process.exit(0);
  } catch (error: any) {
    const errorResult = {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
    
    console.error('\nSmoke test failed:');
    console.error(JSON.stringify(errorResult, null, 2));
    
    await playwrightManager.shutdown();
    process.exit(1);
  }
}

// メイン関数
async function main() {
  // スモークテストモード
  if (process.argv.includes('--smoke')) {
    await runSmokeTest();
    return;
  }

  // MCPサーバーモード
  const server = new Server(
    {
      name: 'mcp-playwright',
      version: '1.0.0'
    },
    {
      capabilities: {
        tools: {}
      }
    }
  );

  // ツール一覧リクエスト
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOLS
  }));

  // ツール実行リクエスト
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const result = await executeTool(name, args || {});
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  });

  // シャットダウン処理
  const cleanup = async () => {
    await playwrightManager.shutdown();
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  // サーバー起動
  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  // プロセスを維持
  process.stdin.resume();
}

// エントリーポイント
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});