#!/usr/bin/env bash
set -euo pipefail

# Test script for notification system
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Testing Claude Code notification system..."
echo "========================================="

# Test 1: Normal completion
echo "Test 1: Normal completion notification"
"$SCRIPT_DIR/notify-enhanced.sh" "Task completed successfully" "Test: Success" "normal"
sleep 2

# Test 2: Error notification
echo "Test 2: Error notification"
"$SCRIPT_DIR/notify-enhanced.sh" "Error: Failed to execute command" "Test: Error" "critical"
sleep 2

# Test 3: Info notification
echo "Test 3: Info notification"
"$SCRIPT_DIR/notify-enhanced.sh" "Waiting for user input" "Test: Info" "info"
sleep 2

# Test 4: Auto-detect error
echo "Test 4: Auto-detect error from message"
"$SCRIPT_DIR/notify-enhanced.sh" "Connection timeout occurred" "Test: Auto-detect"
sleep 2

# Test 5: Tool output hook
echo "Test 5: Tool output hook (success)"
CLAUDE_TOOL_NAME="TestTool" CLAUDE_TOOL_EXIT_CODE=0 CLAUDE_TOOL_DURATION=15 "$SCRIPT_DIR/tool-output-hook.sh"
sleep 2

# Test 6: Tool output hook (failure)
echo "Test 6: Tool output hook (failure)"
CLAUDE_TOOL_NAME="TestTool" CLAUDE_TOOL_EXIT_CODE=1 "$SCRIPT_DIR/tool-output-hook.sh"
sleep 2

# Test 7: Tool input hook
echo "Test 7: Tool input hook"
CLAUDE_TOOL_NAME="TestTool" CLAUDE_BLOCK_REASON="permission required" "$SCRIPT_DIR/tool-input-hook.sh"

echo ""
echo "All tests completed! Check your notification center."