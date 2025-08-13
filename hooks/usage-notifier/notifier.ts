import { exec } from 'child_process';
import { promisify } from 'util';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';
import { UsageData } from './usage_source';

const execAsync = promisify(exec);

export interface NotificationState {
  lastNotified: number | null;
  bucketId: number; // resetAt timestamp to track bucket changes
  notifiedThresholds: number[];
}

export class Notifier {
  private stateFile: string;
  private state: NotificationState;
  private thresholds: number[];
  
  constructor(
    stateFile: string = path.join(__dirname, 'state.json'),
    thresholds: number[] = [50, 70, 90, 100]
  ) {
    this.stateFile = stateFile;
    this.thresholds = thresholds;
    this.state = this.loadState();
  }
  
  private loadState(): NotificationState {
    try {
      if (fs.existsSync(this.stateFile)) {
        const content = fs.readFileSync(this.stateFile, 'utf-8');
        return JSON.parse(content);
      }
    } catch (error) {
      console.warn('Failed to load state, using defaults:', error);
    }
    
    return {
      lastNotified: null,
      bucketId: 0,
      notifiedThresholds: []
    };
  }
  
  private saveState(): void {
    try {
      fs.writeFileSync(this.stateFile, JSON.stringify(this.state, null, 2));
    } catch (error) {
      console.error('Failed to save state:', error);
    }
  }
  
  async maybeNotify(usage: UsageData): Promise<boolean> {
    const { percent, resetAt, source } = usage;
    
    // Check if bucket has reset (new 5-hour window)
    if (this.state.bucketId !== resetAt) {
      // New bucket, reset notification state
      this.state.bucketId = resetAt;
      this.state.lastNotified = null;
      this.state.notifiedThresholds = [];
      this.saveState();
    }
    
    // Find the highest threshold that's been crossed
    const crossedThresholds = this.thresholds.filter(t => percent >= t);
    if (crossedThresholds.length === 0) {
      return false;
    }
    
    const highestThreshold = Math.max(...crossedThresholds);
    
    // Check if we've already notified for this threshold in this bucket
    if (this.state.notifiedThresholds.includes(highestThreshold)) {
      return false;
    }
    
    // Send notification
    const success = await this.sendNotification(
      'Claude Code Usage Alert',
      `Reached ${highestThreshold}% usage (source: ${source})`,
      highestThreshold
    );
    
    if (success) {
      // Mark this threshold as notified
      this.state.lastNotified = highestThreshold;
      this.state.notifiedThresholds.push(highestThreshold);
      this.saveState();
      return true;
    }
    
    return false;
  }
  
  private async sendNotification(
    title: string,
    message: string,
    percent: number
  ): Promise<boolean> {
    const platform = os.platform();
    
    try {
      switch (platform) {
        case 'darwin':
          return await this.notifyMacOS(title, message, percent);
        case 'linux':
          return await this.notifyLinux(title, message, percent);
        case 'win32':
          return await this.notifyWindows(title, message, percent);
        default:
          console.warn(`Unsupported platform for notifications: ${platform}`);
          return false;
      }
    } catch (error) {
      console.error('Failed to send notification:', error);
      return false;
    }
  }
  
  private async notifyMacOS(
    title: string,
    message: string,
    percent: number
  ): Promise<boolean> {
    // Determine urgency sound based on percentage
    const sound = percent >= 90 ? 'Sosumi' : 'Glass';
    
    try {
      // Try terminal-notifier first
      await execAsync(
        `terminal-notifier -title "${title}" -message "${message}" -sound "${sound}" -group "claude-usage"`
      );
      return true;
    } catch (error) {
      // Fallback to osascript
      try {
        const script = `display notification "${message}" with title "${title}" sound name "${sound}"`;
        await execAsync(`osascript -e '${script}'`);
        return true;
      } catch (fallbackError) {
        console.error('Both terminal-notifier and osascript failed:', fallbackError);
        return false;
      }
    }
  }
  
  private async notifyLinux(
    title: string,
    message: string,
    percent: number
  ): Promise<boolean> {
    // Determine urgency level
    const urgency = percent >= 90 ? 'critical' : percent >= 70 ? 'normal' : 'low';
    
    try {
      await execAsync(
        `notify-send "${title}" "${message}" -u ${urgency} -i dialog-information`
      );
      return true;
    } catch (error) {
      console.error('notify-send failed:', error);
      console.log('Please install libnotify-bin: sudo apt-get install libnotify-bin');
      return false;
    }
  }
  
  private async notifyWindows(
    title: string,
    message: string,
    percent: number
  ): Promise<boolean> {
    try {
      // PowerShell toast notification
      const psScript = `
        [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
        [Windows.UI.Notifications.ToastNotification, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
        [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
        
        $template = @"
        <toast>
          <visual>
            <binding template="ToastGeneric">
              <text>${title}</text>
              <text>${message}</text>
            </binding>
          </visual>
          <audio src="${percent >= 90 ? 'ms-winsoundevent:Notification.Reminder' : 'ms-winsoundevent:Notification.Default'}"/>
        </toast>
"@
        
        $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
        $xml.LoadXml($template)
        $toast = New-Object Windows.UI.Notifications.ToastNotification $xml
        [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier("Claude Code").Show($toast)
      `;
      
      await execAsync(`powershell -Command "${psScript.replace(/\n/g, ' ')}"`);
      return true;
    } catch (error) {
      // Fallback to msg command
      try {
        await execAsync(`msg * "${title}: ${message}"`);
        return true;
      } catch (fallbackError) {
        console.error('Windows notification failed:', fallbackError);
        return false;
      }
    }
  }
  
  // Test function to verify notifications work
  async testNotification(): Promise<void> {
    console.log('Testing notification system...');
    const success = await this.sendNotification(
      'Claude Code Test',
      'Notification system is working!',
      50
    );
    console.log(success ? '✅ Notification sent successfully' : '❌ Notification failed');
  }
}

// Export singleton instance
export const notifier = new Notifier();

// Export for testing
export async function testNotifications(): Promise<void> {
  const testNotifier = new Notifier();
  
  console.log('Testing notifications at different thresholds...');
  
  for (const threshold of [50, 70, 90, 100]) {
    console.log(`\nTesting ${threshold}% notification...`);
    const mockUsage: UsageData = {
      percent: threshold,
      resetAt: Date.now() + 2 * 60 * 60 * 1000,
      source: 'estimate',
      remaining: '2h 0m'
    };
    
    await testNotifier.maybeNotify(mockUsage);
    
    // Wait a bit between notifications
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('\n✅ Notification test complete');
}