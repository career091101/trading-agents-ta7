#!/usr/bin/env bash
set -euo pipefail

# Claude Code assistant-message hook
# Monitors assistant output for errors and critical issues

# Get the directory of this script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Read message from stdin or environment
MESSAGE="${CLAUDE_ASSISTANT_MESSAGE:-$(cat)}"

# Check for error patterns
ERROR_PATTERNS=(
    "error"
    "fail"
    "timeout"
    "exception"
    "crash"
    "abort"
    "panic"
    "fatal"
    "critical"
    "unable to"
    "could not"
    "permission denied"
    "not found"
    "undefined"
    "null pointer"
    "segmentation fault"
)

# Check if message contains any error pattern
contains_error=false
for pattern in "${ERROR_PATTERNS[@]}"; do
    if echo "$MESSAGE" | grep -iE "$pattern" >/dev/null 2>&1; then
        contains_error=true
        matched_pattern="$pattern"
        break
    fi
done

# Send notification only for critical errors
if [ "$contains_error" = true ]; then
    # Extract a brief excerpt from the error message
    excerpt=$(echo "$MESSAGE" | grep -iE "$matched_pattern" | head -1 | cut -c1-100)
    if [ -n "$excerpt" ]; then
        msg="Error detected: $excerpt..."
    else
        msg="Error detected in output"
    fi
    
    "$SCRIPT_DIR/notify-enhanced.sh" "$msg" "Claude Code Alert" "critical"
    
    # Log the error
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Error detected - Pattern: $matched_pattern" >> "$SCRIPT_DIR/../logs/assistant-errors.log"
    echo "$MESSAGE" >> "$SCRIPT_DIR/../logs/assistant-errors.log"
    echo "---" >> "$SCRIPT_DIR/../logs/assistant-errors.log"
fi