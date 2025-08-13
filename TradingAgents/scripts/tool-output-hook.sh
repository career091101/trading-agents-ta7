#!/usr/bin/env bash
set -euo pipefail

# Claude Code tool-output-block hook
# Triggered when a tool completes execution (Stop equivalent)

# Get the directory of this script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Read tool name and output from environment or stdin
TOOL_NAME="${CLAUDE_TOOL_NAME:-Tool}"
TOOL_OUTPUT="${CLAUDE_TOOL_OUTPUT:-}"
EXIT_CODE="${CLAUDE_TOOL_EXIT_CODE:-0}"

# Determine message based on exit code and output
if [ "$EXIT_CODE" -ne 0 ]; then
    # Tool failed
    msg="❌ $TOOL_NAME failed with exit code $EXIT_CODE"
    urgency="critical"
elif echo "$TOOL_OUTPUT" | grep -iE "error|fail|timeout|exception" >/dev/null 2>&1; then
    # Tool succeeded but output contains error keywords
    msg="⚠️ $TOOL_NAME completed with warnings"
    urgency="critical"
else
    # Tool succeeded normally
    msg="✅ $TOOL_NAME completed successfully"
    urgency="normal"
fi

# Check if this is a long-running job (more than 10 seconds)
if [ -n "${CLAUDE_TOOL_DURATION:-}" ] && [ "${CLAUDE_TOOL_DURATION}" -gt 10 ]; then
    msg="$msg (${CLAUDE_TOOL_DURATION}s)"
    # Always notify for long-running jobs
    "$SCRIPT_DIR/notify-enhanced.sh" "$msg" "Long Job Complete" "$urgency"
elif [ "$urgency" = "critical" ]; then
    # Always notify for errors
    "$SCRIPT_DIR/notify-enhanced.sh" "$msg" "Tool Error" "$urgency"
fi

# Log for debugging
echo "[$(date '+%Y-%m-%d %H:%M:%S')] $msg" >> "$SCRIPT_DIR/../logs/tool-output.log"