# Claude Code Usage Notifier 🔥

Real-time usage monitoring and desktop notifications for Claude Code with automatic 5-hour bucket tracking.

## Features

- **Real-time Status Display**: Shows usage percentage with color coding
  - ✅ Green: < 70%
  - ⚡ Yellow: 70-89%
  - 🔥 Red: 90-99%
  - 🚨 Blinking Red: 100%

- **Desktop Notifications**: Alerts at 50%, 70%, 90%, and 100% thresholds
- **Smart Bucket Tracking**: Automatically resets after 5-hour windows
- **3-Tier Data Sources**:
  1. `ccusage` tool (if available)
  2. `/status` command parsing
  3. Message count estimation (fallback)

## Installation

### 1. Install Dependencies

```bash
# Using npm
npm install

# Using pnpm (recommended)
pnpm install

# Using yarn
yarn install
```

### 2. macOS: Install Notification Support

```bash
# Install terminal-notifier for better notifications
brew install terminal-notifier

# If brew is not available, the system will use osascript (built-in)
```

### 3. Linux: Install Notification Support

```bash
# Ubuntu/Debian
sudo apt-get install libnotify-bin

# Fedora
sudo dnf install libnotify

# Arch
sudo pacman -S libnotify
```

## Usage

### Start Monitoring

```bash
# Start the usage watcher
npm run usage:watch

# Or with pnpm
pnpm usage:watch

# Or directly with tsx
tsx hooks/usage-notifier/watcher.ts
```

### Test Mode

Run with mock data to verify everything works:

```bash
npm run usage:test
```

This will simulate crossing all thresholds and test notifications.

### Test Notifications Only

```bash
npm run usage:notify-test
```

## Status Line Display

The status line shows:
```
🔥 Usage 72% (reset in 1h 12m) [ccusage]
```

- **Icon**: Changes based on usage level
- **Percentage**: Current usage with color coding
- **Reset Timer**: Time until 5-hour bucket resets
- **Source**: Data source in brackets (ccusage/status/estimate)

## Configuration

Edit `hooks/usage-notifier/config.json`:

```json
{
  "thresholds": [50, 70, 90, 100],
  "pollIntervalMs": 30000,
  "colors": {
    "ok": "green",
    "warn": "yellow",
    "hot": "red",
    "max": "red"
  },
  "modelWeights": {
    "opus": 5,
    "sonnet": 1,
    "haiku": 0.3
  }
}
```

## Notification Examples

### macOS
![Notification at 50%](notification-50.png)
- Uses `terminal-notifier` or `osascript`
- Sound alerts for critical thresholds

### Linux
- Uses `notify-send` with urgency levels
- Critical urgency for 90%+ usage

### Windows
- PowerShell toast notifications
- Fallback to `msg` command if needed

## Troubleshooting

### Notifications Not Appearing

**macOS**:
- Check System Preferences → Notifications → Terminal
- Ensure Do Not Disturb is off
- Try: `osascript -e 'display notification "Test" with title "Test"'`

**Linux**:
- Verify: `notify-send "Test" "Test message"`
- Check notification daemon is running: `ps aux | grep notification`

**Windows**:
- Check Focus Assist settings
- Ensure PowerShell execution policy allows scripts

### Permission Issues

```bash
# Make watcher executable
chmod +x hooks/usage-notifier/watcher.ts

# macOS: Grant terminal notification access
# System Preferences → Security & Privacy → Privacy → Notifications
```

### No Usage Data

1. Check if `ccusage` is installed:
   ```bash
   ls ~/.local/bin/ccusage
   ```

2. Verify Claude Code is running:
   ```bash
   claude code --status
   ```

3. Check fallback estimation is working:
   ```bash
   ls ~/.claude/projects/
   ```

## How It Works

1. **Data Collection**: Polls every 30 seconds for usage data
2. **Status Update**: Updates status line with current percentage
3. **Notification Check**: Sends notification if threshold crossed
4. **State Tracking**: Remembers notified thresholds per bucket
5. **Bucket Reset**: Clears notifications when 5-hour window resets

## File Structure

```
hooks/usage-notifier/
├── config.json      # User configuration
├── state.json       # Notification state tracking
├── usage_source.ts  # Data fetching logic
├── statusline.ts    # Status display formatting
├── notifier.ts      # OS-specific notifications
├── watcher.ts       # Main monitoring loop
└── README.md        # This file
```

## Development

### Adding New Data Sources

Edit `usage_source.ts` and add your source to the fallback chain:

```typescript
export async function getUsage(): Promise<UsageData> {
  // Try your custom source
  const customData = await tryCustomSource();
  if (customData) return customData;
  
  // ... existing sources
}
```

### Customizing Notifications

Edit `notifier.ts` to modify notification behavior or add new platforms.

### Changing Thresholds

Update `config.json`:
```json
{
  "thresholds": [25, 50, 75, 90, 100]
}
```

## Support

For issues or questions:
1. Check the troubleshooting section
2. Run test mode: `npm run usage:test`
3. Check logs in the console output
4. Verify your Claude Code version supports status commands

---

**Note**: This tool is designed for Claude Code Max plan users with 5-hour usage buckets. Adjust configuration for different plans if needed.