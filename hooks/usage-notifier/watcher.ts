#!/usr/bin/env tsx

import * as fs from 'fs';
import * as path from 'path';
import { getUsage, mockUsage } from './usage_source';
import { statusLine } from './statusline';
import { notifier } from './notifier';

interface Config {
  thresholds: number[];
  pollIntervalMs: number;
  colors: {
    ok: string;
    warn: string;
    hot: string;
    max: string;
  };
  modelWeights: {
    [key: string]: number;
  };
}

class UsageWatcher {
  private config: Config;
  private interval: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;
  
  constructor() {
    this.config = this.loadConfig();
    this.setupSignalHandlers();
  }
  
  private loadConfig(): Config {
    const configPath = path.join(__dirname, 'config.json');
    
    const defaultConfig: Config = {
      thresholds: [50, 70, 90, 100],
      pollIntervalMs: 30000,
      colors: {
        ok: 'green',
        warn: 'yellow',
        hot: 'red',
        max: 'red'
      },
      modelWeights: {
        opus: 5,
        sonnet: 1,
        haiku: 0.3
      }
    };
    
    try {
      if (fs.existsSync(configPath)) {
        const userConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        return { ...defaultConfig, ...userConfig };
      }
    } catch (error) {
      console.warn('Failed to load config, using defaults:', error);
    }
    
    // Save default config for future use
    try {
      fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2));
    } catch (error) {
      console.error('Failed to save default config:', error);
    }
    
    return defaultConfig;
  }
  
  private setupSignalHandlers(): void {
    process.on('SIGINT', () => this.stop());
    process.on('SIGTERM', () => this.stop());
  }
  
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('Watcher is already running');
      return;
    }
    
    console.log('🚀 Starting Claude Code Usage Watcher...');
    console.log(`📊 Thresholds: ${this.config.thresholds.join(', ')}%`);
    console.log(`⏱️  Poll interval: ${this.config.pollIntervalMs / 1000}s`);
    console.log('');
    
    this.isRunning = true;
    
    // Initial check
    await this.check();
    
    // Set up polling
    this.interval = setInterval(async () => {
      await this.check();
    }, this.config.pollIntervalMs);
    
    console.log('✅ Watcher started successfully\n');
  }
  
  stop(): void {
    if (!this.isRunning) return;
    
    console.log('\n🛑 Stopping watcher...');
    
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    
    this.isRunning = false;
    console.log('👋 Watcher stopped');
    process.exit(0);
  }
  
  private async check(): Promise<void> {
    try {
      // Get current usage
      const usage = await getUsage();
      
      // Update status line
      const statusOutput = statusLine.update(usage);
      
      // Log to console for debugging
      console.log(`[${new Date().toLocaleTimeString()}] ${statusOutput}`);
      
      // Check if notification needed
      await notifier.maybeNotify(usage);
      
    } catch (error) {
      console.error('Error during check:', error);
    }
  }
  
  // Test mode with mock data
  async runTest(): Promise<void> {
    console.log('🧪 Running test mode with mock data...\n');
    
    const testPercentages = [30, 50, 55, 70, 75, 90, 95, 100];
    
    for (const percent of testPercentages) {
      console.log(`\n📊 Testing ${percent}% usage...`);
      
      const usage = await mockUsage(percent);
      
      // Update status line
      const statusOutput = statusLine.update(usage);
      console.log(`Status: ${statusOutput}`);
      
      // Try to notify
      const notified = await notifier.maybeNotify(usage);
      if (notified) {
        console.log(`🔔 Notification sent for ${percent}%`);
      }
      
      // Wait between tests
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    
    console.log('\n✅ Test complete!');
    
    // Test bucket reset
    console.log('\n🔄 Testing bucket reset...');
    
    // Clear state file to simulate reset
    const stateFile = path.join(__dirname, 'state.json');
    if (fs.existsSync(stateFile)) {
      fs.unlinkSync(stateFile);
    }
    
    console.log('State cleared, testing 50% again after reset...');
    const resetUsage = await mockUsage(50);
    const notified = await notifier.maybeNotify(resetUsage);
    if (notified) {
      console.log('🔔 Notification sent after bucket reset');
    }
    
    console.log('\n🎉 All tests completed!');
  }
}

// Main execution
async function main() {
  const watcher = new UsageWatcher();
  
  // Check for test mode
  const args = process.argv.slice(2);
  if (args.includes('--test')) {
    await watcher.runTest();
    process.exit(0);
  }
  
  // Normal mode
  await watcher.start();
  
  // Keep process alive
  process.stdin.resume();
}

// Run if executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

export { UsageWatcher };