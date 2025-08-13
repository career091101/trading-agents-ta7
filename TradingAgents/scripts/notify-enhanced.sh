#!/usr/bin/env bash
set -euo pipefail

# Arguments
msg="${1:-Done}"
title="${2:-Claude Code}"
urgency="${3:-normal}"  # normal, critical, info

# Detect error keywords in message
if echo "$msg" | grep -iE "error|fail|timeout|exception|crash|abort" >/dev/null 2>&1; then
    urgency="critical"
fi

# Send notification based on urgency
if command -v terminal-notifier >/dev/null 2>&1; then
    case "$urgency" in
        critical)
            terminal-notifier -title "⚠️ $title" -message "$msg" -group "claude-code" -sound "Basso" -contentImage "/System/Library/CoreServices/CoreTypes.bundle/Contents/Resources/AlertStopIcon.icns"
            ;;
        info)
            terminal-notifier -title "ℹ️ $title" -message "$msg" -group "claude-code" -sound "Pop"
            ;;
        *)
            terminal-notifier -title "✅ $title" -message "$msg" -group "claude-code" -sound "default"
            ;;
    esac
elif command -v osascript >/dev/null 2>&1; then
    # Fallback to osascript if terminal-notifier is not installed
    case "$urgency" in
        critical)
            osascript -e "display notification \"$msg\" with title \"⚠️ $title\" sound name \"Basso\""
            ;;
        info)
            osascript -e "display notification \"$msg\" with title \"ℹ️ $title\" sound name \"Pop\""
            ;;
        *)
            osascript -e "display notification \"$msg\" with title \"✅ $title\" sound name \"default\""
            ;;
    esac
else
    # Console fallback
    case "$urgency" in
        critical)
            echo "⚠️ CRITICAL: $title - $msg"
            ;;
        info)
            echo "ℹ️ INFO: $title - $msg"
            ;;
        *)
            echo "✅ SUCCESS: $title - $msg"
            ;;
    esac
fi