#!/bin/bash
# Ralph Loop stop hook for Kiro (registered as a v1 "Stop" hook in ralph.json).
# When the agent finishes a turn, decide whether to feed the same prompt back
# for another iteration or let the turn end.
#
# Continue: print {"decision":"block","reason":"<prompt>"} and exit 0.
# Finish:   print nothing and exit 0.
set -euo pipefail

HOOK_INPUT=$(cat || true)

# Keep the last raw event for debugging the event shape. Outside the repo on purpose.
printf '%s' "$HOOK_INPUT" > "${TMPDIR:-/tmp}/kiro-ralph-last-stop-event.json" 2>/dev/null || true
printf '%s %s\n' "$(date '+%H:%M:%S')" "$HOOK_INPUT" >> "${TMPDIR:-/tmp}/kiro-ralph-stop.log" 2>/dev/null || true

json_field() {
  # Print the first non-empty string value among the given jq paths, or nothing.
  local paths="$1"
  printf '%s' "$HOOK_INPUT" | jq -r "[$paths] | map(select(type == \"string\" and length > 0)) | first // empty" 2>/dev/null || true
}

PROJECT_DIR=$(json_field '.cwd, .workspace_root, .project_dir')
if [[ -z "$PROJECT_DIR" ]]; then
  PROJECT_DIR=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
fi
STATE_FILE="$PROJECT_DIR/.kiro/ralph/scratchpad.md"

if [[ ! -f "$STATE_FILE" ]]; then
  exit 0
fi

stop_loop() {
  echo "Ralph loop: $1" >&2
  rm -f "$STATE_FILE"
  exit 0
}

FRONTMATTER=$(sed -n '/^---$/,/^---$/{ /^---$/d; p; }' "$STATE_FILE")
ITERATION=$(echo "$FRONTMATTER" | grep '^iteration:' | sed 's/iteration: *//' || true)
MAX_ITERATIONS=$(echo "$FRONTMATTER" | grep '^max_iterations:' | sed 's/max_iterations: *//' || true)
COMPLETION_PROMISE=$(echo "$FRONTMATTER" | grep '^completion_promise:' | sed 's/completion_promise: *//' | sed 's/^"\(.*\)"$/\1/' || true)

[[ "$ITERATION" =~ ^[0-9]+$ ]] || stop_loop "state file corrupted (iteration: '$ITERATION'). Stopping."
[[ "$MAX_ITERATIONS" =~ ^[0-9]+$ ]] || stop_loop "state file corrupted (max_iterations: '$MAX_ITERATIONS'). Stopping."

# Completion check: did the turn that just ended emit <promise>TEXT</promise>?
if [[ -n "$COMPLETION_PROMISE" && "$COMPLETION_PROMISE" != "null" ]]; then
  LAST_MESSAGE=$(json_field '.last_assistant_message, .assistant_response, .response, .text')
  if [[ -n "$LAST_MESSAGE" ]]; then
    PROMISE_TEXT=$(printf '%s' "$LAST_MESSAGE" | perl -0777 -ne 'if (/<promise>(.*?)<\/promise>/s) { $p = $1; $p =~ s/^\s+|\s+$//g; $p =~ s/\s+/ /g; print $p }' 2>/dev/null || true)
    if [[ "$PROMISE_TEXT" == "$COMPLETION_PROMISE" ]]; then
      stop_loop "completion promise fulfilled at iteration $ITERATION."
    fi
  fi
fi

if [[ $MAX_ITERATIONS -gt 0 && $ITERATION -ge $MAX_ITERATIONS ]]; then
  stop_loop "max iterations ($MAX_ITERATIONS) reached."
fi

PROMPT_TEXT=$(awk '/^---$/{i++; next} i>=2' "$STATE_FILE")
[[ -n "$PROMPT_TEXT" ]] || stop_loop "no prompt text found in state file. Stopping."

NEXT_ITERATION=$((ITERATION + 1))
TEMP_FILE="${STATE_FILE}.tmp.$$"
sed "s/^iteration: .*/iteration: $NEXT_ITERATION/" "$STATE_FILE" > "$TEMP_FILE"
mv "$TEMP_FILE" "$STATE_FILE"

if [[ -n "$COMPLETION_PROMISE" && "$COMPLETION_PROMISE" != "null" ]]; then
  HEADER="[Ralph loop iteration $NEXT_ITERATION. To complete: output <promise>$COMPLETION_PROMISE</promise> ONLY when genuinely true.]"
else
  HEADER="[Ralph loop iteration $NEXT_ITERATION.]"
fi

jq -n --arg reason "$HEADER
$PROMPT_TEXT" '{decision: "block", reason: $reason}'
exit 0
