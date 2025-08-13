#!/usr/bin/env bash
set -euo pipefail

# Claude Code tool-input-block hook
# Triggered when waiting for permission or user input (Notification equivalent)

# Get the directory of this script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Read tool name and reason from environment or stdin
TOOL_NAME="${CLAUDE_TOOL_NAME:-Tool}"
BLOCK_REASON="${CLAUDE_BLOCK_REASON:-}"

# Determine message based on block reason
case "$BLOCK_REASON" in
    *permission*)
        msg="🔐 Permission required for $TOOL_NAME"
        urgency="info"
        ;;
    *input*)
        msg="⌨️ User input needed for $TOOL_NAME"
        urgency="info"
        ;;
    *confirm*)
        msg="❓ Confirmation required for $TOOL_NAME"
        urgency="info"
        ;;
    *)
        msg="⏸️ $TOOL_NAME is waiting"
        urgency="info"
        ;;
esac

# Send notification
"$SCRIPT_DIR/notify-enhanced.sh" "$msg" "Action Required" "$urgency"

# Log for debugging
echo "[$(date '+%Y-%m-%d %H:%M:%S')] $msg - Reason: $BLOCK_REASON" >> "$SCRIPT_DIR/../logs/tool-input.log"