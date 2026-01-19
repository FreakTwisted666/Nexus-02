#!/usr/bin/env python3
"""SubagentStop hook - Logs when a subagent completes."""

import json
import sys
from datetime import datetime
from pathlib import Path


def parse_hook_input():
    """Parse JSON input from stdin."""
    try:
        input_text = sys.stdin.read()
        if input_text.strip():
            return json.loads(input_text)
    except json.JSONDecodeError:
        pass

    if len(sys.argv) > 1:
        input_file = Path(sys.argv[1])
        if input_file.exists():
            with open(input_file, 'r', encoding='utf-8') as f:
                return json.load(f)

    return {}


def log_subagent_stop(data):
    """Log subagent stop event."""
    log_dir = Path.home() / '.claude' / 'logs'
    log_dir.mkdir(parents=True, exist_ok=True)

    log_file = log_dir / 'subagents.log'

    entry = {
        'timestamp': datetime.now().isoformat(),
        'event': 'subagent_stop',
        'agent_type': data.get('subagent_type', data.get('agentType', 'unknown')),
        'session_id': data.get('session_id', data.get('sessionId', '')),
        'duration_ms': data.get('duration_ms', data.get('duration', 0)),
        'working_dir': Path.cwd().as_posix()
    }

    try:
        with open(log_file, 'a', encoding='utf-8') as f:
            f.write(json.dumps(entry) + '\n')
    except (IOError, OSError):
        pass


def main():
    """Main entry point for SubagentStop hook."""
    data = parse_hook_input()
    log_subagent_stop(data)

    response = {
        'success': True,
        'event': 'subagent_stop'
    }

    print(json.dumps(response))
    sys.exit(0)


if __name__ == '__main__':
    main()
