import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

export interface UsageData {
  percent: number;
  resetAt: number; // Unix timestamp
  source: 'ccusage' | 'status' | 'estimate';
  remaining?: string; // Human-readable time remaining
}

interface ModelWeights {
  opus: number;
  sonnet: number;
  haiku: number;
  [key: string]: number;
}

const MODEL_WEIGHTS: ModelWeights = {
  opus: 5,
  sonnet: 1,
  haiku: 0.3,
  'claude-3-opus': 5,
  'claude-3-sonnet': 1,
  'claude-3-haiku': 0.3
};

// Try to get usage from ccusage tool if available
async function tryGetUsageFromCCUsage(): Promise<UsageData | null> {
  try {
    const ccusagePath = path.join(os.homedir(), '.local', 'bin', 'ccusage');
    if (!fs.existsSync(ccusagePath)) {
      return null;
    }

    const { stdout } = await execAsync(ccusagePath);
    
    // Parse ccusage output (expecting JSON or structured text)
    const percentMatch = stdout.match(/(\d+(?:\.\d+)?)\s*%/);
    const resetMatch = stdout.match(/reset[s]?\s+in\s+(\d+)\s*h\s*(\d+)\s*m/i) ||
                       stdout.match(/(\d+)\s*h\s*(\d+)\s*m\s*left/i);
    
    if (percentMatch) {
      const percent = parseFloat(percentMatch[1]);
      let resetAt = Date.now() + 5 * 60 * 60 * 1000; // Default 5 hours
      
      if (resetMatch) {
        const hours = parseInt(resetMatch[1]) || 0;
        const minutes = parseInt(resetMatch[2]) || 0;
        resetAt = Date.now() + (hours * 60 + minutes) * 60 * 1000;
      }
      
      return {
        percent: Math.min(100, percent),
        resetAt,
        source: 'ccusage',
        remaining: formatTimeRemaining(resetAt - Date.now())
      };
    }
  } catch (error) {
    // ccusage not available or errored
  }
  return null;
}

// Try to get usage from Claude Code /status command
async function tryGetUsageFromStatus(): Promise<UsageData | null> {
  try {
    // Try different methods to invoke /status
    const methods = [
      'claude code --status 2>/dev/null',
      'echo "/status" | claude code 2>/dev/null',
      'claude --status 2>/dev/null'
    ];
    
    for (const cmd of methods) {
      try {
        const { stdout } = await execAsync(cmd, { timeout: 5000 });
        
        // Parse various status output formats
        const patterns = [
          /usage:\s*(\d+(?:\.\d+)?)\s*%/i,
          /(\d+(?:\.\d+)?)\s*%\s*(?:of|\/)\s*limit/i,
          /tokens?\s*used:\s*(\d+(?:\.\d+)?)\s*%/i,
          /(\d+(?:\.\d+)?)\s*%\s*consumed/i
        ];
        
        for (const pattern of patterns) {
          const match = stdout.match(pattern);
          if (match) {
            const percent = parseFloat(match[1]);
            
            // Try to extract reset time
            const resetMatch = stdout.match(/reset[s]?\s+(?:in\s+)?(\d+)\s*h\s*(\d+)\s*m/i) ||
                              stdout.match(/(\d+)\s*h\s*(\d+)\s*m\s*(?:left|remaining)/i);
            
            let resetAt = Date.now() + 5 * 60 * 60 * 1000;
            if (resetMatch) {
              const hours = parseInt(resetMatch[1]) || 0;
              const minutes = parseInt(resetMatch[2]) || 0;
              resetAt = Date.now() + (hours * 60 + minutes) * 60 * 1000;
            }
            
            return {
              percent: Math.min(100, percent),
              resetAt,
              source: 'status',
              remaining: formatTimeRemaining(resetAt - Date.now())
            };
          }
        }
      } catch (error) {
        // Try next method
      }
    }
  } catch (error) {
    // Status command not available
  }
  return null;
}

// Estimate usage based on prompts sent (fallback)
async function estimateUsage(): Promise<UsageData> {
  try {
    // Check for transcript files to count messages
    const claudeDir = path.join(os.homedir(), '.claude');
    const projectsDir = path.join(claudeDir, 'projects');
    
    let totalWeight = 0;
    let messageCount = 0;
    let lastMessageTime = 0;
    
    if (fs.existsSync(projectsDir)) {
      const projects = fs.readdirSync(projectsDir);
      const fiveHoursAgo = Date.now() - 5 * 60 * 60 * 1000;
      
      for (const project of projects) {
        const projectPath = path.join(projectsDir, project);
        if (!fs.statSync(projectPath).isDirectory()) continue;
        
        const transcripts = fs.readdirSync(projectPath)
          .filter(f => f.endsWith('.jsonl'));
        
        for (const transcript of transcripts) {
          const transcriptPath = path.join(projectPath, transcript);
          const stat = fs.statSync(transcriptPath);
          
          // Only count recent sessions
          if (stat.mtime.getTime() > fiveHoursAgo) {
            const content = fs.readFileSync(transcriptPath, 'utf-8');
            const lines = content.split('\n').filter(l => l.trim());
            
            for (const line of lines) {
              try {
                const entry = JSON.parse(line);
                if (entry.type === 'user' && entry.timestamp) {
                  const msgTime = new Date(entry.timestamp).getTime();
                  if (msgTime > fiveHoursAgo) {
                    messageCount++;
                    lastMessageTime = Math.max(lastMessageTime, msgTime);
                    
                    // Try to detect model from context
                    const model = entry.model || 'sonnet';
                    const weight = MODEL_WEIGHTS[model.toLowerCase()] || 1;
                    totalWeight += weight;
                  }
                }
              } catch (e) {
                // Skip invalid JSON lines
              }
            }
          }
        }
      }
    }
    
    // Estimate percentage based on weighted message count
    // Assume 100 weighted messages = 100% (adjust based on your plan)
    const percent = Math.min(100, (totalWeight / 100) * 100);
    
    // Calculate reset time (5 hours from first message in window)
    const resetAt = lastMessageTime > 0 
      ? lastMessageTime + 5 * 60 * 60 * 1000
      : Date.now() + 5 * 60 * 60 * 1000;
    
    return {
      percent: Math.round(percent),
      resetAt,
      source: 'estimate',
      remaining: formatTimeRemaining(resetAt - Date.now())
    };
  } catch (error) {
    // Return safe defaults
    return {
      percent: 0,
      resetAt: Date.now() + 5 * 60 * 60 * 1000,
      source: 'estimate',
      remaining: '5h 0m'
    };
  }
}

function formatTimeRemaining(ms: number): string {
  if (ms <= 0) return '0m';
  
  const hours = Math.floor(ms / (60 * 60 * 1000));
  const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

// Main export function with 3-tier fallback
export async function getUsage(): Promise<UsageData> {
  // Try ccusage first
  const ccusageData = await tryGetUsageFromCCUsage();
  if (ccusageData) return ccusageData;
  
  // Try /status command
  const statusData = await tryGetUsageFromStatus();
  if (statusData) return statusData;
  
  // Fallback to estimation
  return await estimateUsage();
}

// Export for testing
export async function mockUsage(percent: number): Promise<UsageData> {
  return {
    percent,
    resetAt: Date.now() + 2 * 60 * 60 * 1000, // 2 hours from now
    source: 'estimate',
    remaining: '2h 0m'
  };
}