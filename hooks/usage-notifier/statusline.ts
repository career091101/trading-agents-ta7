import chalk from 'chalk';
import { UsageData } from './usage_source';

export interface StatusLineConfig {
  colors: {
    ok: string;
    warn: string;
    hot: string;
    max: string;
  };
}

const DEFAULT_COLORS: StatusLineConfig['colors'] = {
  ok: 'green',
  warn: 'yellow', 
  hot: 'red',
  max: 'red'
};

export class StatusLine {
  private colors: StatusLineConfig['colors'];
  private lastOutput: string = '';
  
  constructor(config?: Partial<StatusLineConfig>) {
    this.colors = config?.colors || DEFAULT_COLORS;
  }
  
  update(usage: UsageData): string {
    const output = this.format(usage);
    this.lastOutput = output;
    
    // Output to stdout for integration with Claude Code statusline
    process.stdout.write(output + '\n');
    
    return output;
  }
  
  format(usage: UsageData): string {
    const { percent, remaining, source } = usage;
    
    // Determine color based on percentage
    let color: keyof typeof chalk;
    let icon = '🔥';
    
    if (percent >= 100) {
      color = this.colors.max as keyof typeof chalk;
      icon = '🚨'; // Alert icon for max
    } else if (percent >= 90) {
      color = this.colors.hot as keyof typeof chalk;
      icon = '🔥';
    } else if (percent >= 70) {
      color = this.colors.warn as keyof typeof chalk;
      icon = '⚡';
    } else {
      color = this.colors.ok as keyof typeof chalk;
      icon = '✅';
    }
    
    // Format the status line
    const percentStr = `${percent.toFixed(0)}%`;
    const resetStr = remaining ? `reset in ${remaining}` : '';
    
    // Build the output string with color
    let output = `${icon} Usage `;
    
    // Apply color to percentage
    if (percent >= 100) {
      // Blinking effect for 100%
      output += chalk.bold[color](chalk.bgRed.white(` ${percentStr} `));
    } else {
      output += chalk.bold[color](percentStr);
    }
    
    if (resetStr) {
      output += chalk.gray(` (${resetStr})`);
    }
    
    // Add source indicator in tooltip/small text
    output += chalk.dim(` [${source}]`);
    
    return output;
  }
  
  // For terminal display with ANSI codes
  formatTerminal(usage: UsageData): string {
    const { percent, remaining } = usage;
    
    let colorCode = '\x1b[32m'; // Green
    if (percent >= 100) {
      colorCode = '\x1b[5;31m'; // Blinking red
    } else if (percent >= 90) {
      colorCode = '\x1b[31m'; // Red
    } else if (percent >= 70) {
      colorCode = '\x1b[33m'; // Yellow
    }
    
    const icon = percent >= 100 ? '🚨' : '🔥';
    const resetStr = remaining ? ` (reset in ${remaining})` : '';
    
    return `${icon} Usage ${colorCode}${percent.toFixed(0)}%\x1b[0m${resetStr}`;
  }
  
  // For integration with Claude Code's statusline API
  toJSON(usage: UsageData): object {
    return {
      text: this.format(usage),
      tooltip: `Claude Code Usage: ${usage.percent}% (Source: ${usage.source})`,
      color: this.getColorForPercent(usage.percent),
      priority: usage.percent >= 90 ? 1 : 2
    };
  }
  
  private getColorForPercent(percent: number): string {
    if (percent >= 100) return '#ff0000';
    if (percent >= 90) return '#ff4444';
    if (percent >= 70) return '#ffaa00';
    return '#00aa00';
  }
}

// Export singleton instance for easy use
export const statusLine = new StatusLine();

// Export update function for direct use
export function updateStatusLine(usage: UsageData): string {
  return statusLine.update(usage);
}