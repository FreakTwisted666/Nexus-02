#!/usr/bin/env python3
"""ESLint Checker Hook.

This hook runs after TypeScript/JavaScript file edits (Write/Edit on .ts/.tsx/.js/.jsx files).
It runs ESLint to detect code quality issues, forbidden patterns, and unused variables.
"""

import json
import os
import subprocess
import sys
from datetime import datetime
from pathlib import Path


def parse_hook_input():
    """Parse JSON input from stdin.

    Returns:
        dict: Parsed hook input data
    """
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


def find_eslint_config(start_dir: Path) -> Path | None:
    """Find ESLint config by searching upward from start_dir.

    Args:
        start_dir: Directory to start searching from

    Returns:
        Path to ESLint config if found, None otherwise
    """
    current = start_dir
    while current != current.parent:
        for config_name in ('eslint.config.js', 'eslint.config.mjs', '.eslintrc.js', '.eslintrc.json', '.eslintrc.yml'):
            config = current / config_name
            if config.exists():
                return config
        current = current.parent
    return None


def parse_eslint_output(output: str, file_path: str) -> list:
    """Parse ESLint JSON output and extract error information.

    Args:
        output: Raw ESLint JSON output
        file_path: Path to the file being checked

    Returns:
        List of error dictionaries
    """
    errors = []

    try:
        eslint_data = json.loads(output)

        # Handle both flat config format and legacy format
        results = eslint_data if isinstance(eslint_data, list) else eslint_data.get('results', [])

        for result in results:
            for message in result.get('messages', []):
                errors.append({
                    'file': result.get('filePath', file_path),
                    'line': message.get('line', 0),
                    'column': message.get('column', 0),
                    'severity': 'error' if message.get('severity') == 2 else 'warning',
                    'code': message.get('ruleId', 'UNKNOWN'),
                    'message': message.get('message', 'Unknown error')
                })
    except (json.JSONDecodeError, KeyError, TypeError):
        # Fallback: try parsing text output
        for line in output.split('\n'):
            if 'error' in line.lower() or 'warning' in line.lower():
                errors.append({
                    'file': file_path,
                    'line': 0,
                    'column': 0,
                    'severity': 'error',
                    'code': 'PARSE_ERROR',
                    'message': line.strip()
                })

    return errors


def run_eslint_check(file_path: str, project_dir: Path) -> dict:
    """Run ESLint on the specific file and parse the results.

    Args:
        file_path: Path to the file being checked
        project_dir: Project directory to search for ESLint config

    Returns:
        Dictionary with check results
    """
    # Determine the eslint command to use
    # Priority: local node_modules/.bin/eslint > npx eslint
    eslint_cmd = None

    # Check for local eslint in node_modules
    local_eslint = project_dir / 'node_modules' / '.bin' / 'eslint'
    if local_eslint.exists():
        eslint_cmd = [str(local_eslint)]
    # On Windows, also check for eslint.cmd
    elif (project_dir / 'node_modules' / '.bin' / 'eslint.cmd').exists():
        eslint_cmd = [str(project_dir / 'node_modules' / '.bin' / 'eslint.cmd')]
    # Fallback to npx
    else:
        eslint_cmd = ['npx', '-y', 'eslint']

    # Add flags for JSON output and specific file
    eslint_cmd.extend(['--format', 'json', str(file_path)])

    try:
        result = subprocess.run(
            eslint_cmd,
            cwd=project_dir,
            capture_output=True,
            text=True,
            timeout=30,
            shell=True if os.name == 'nt' else False
        )

        # Parse JSON output
        errors = parse_eslint_output(result.stdout, file_path)

        return {
            'success': len(errors) == 0,
            'has_errors': len(errors) > 0,
            'error_count': len(errors),
            'errors': errors,
            'raw_output': result.stdout + result.stderr
        }
    except subprocess.TimeoutExpired:
        return {
            'success': False,
            'has_errors': True,
            'error_count': 1,
            'errors': [{'code': 'TIMEOUT', 'message': 'ESLint check timed out after 30 seconds'}]
        }
    except FileNotFoundError:
        return {
            'success': False,
            'has_errors': True,
            'error_count': 1,
            'errors': [{'code': 'NOT_FOUND', 'message': 'ESLint not found in PATH or node_modules'}]
        }
    except Exception as e:
        # If ESLint fails to run, it might not be installed - that's OK
        return {
            'success': True,
            'skipped': True,
            'reason': f'ESLint not available: {str(e)}'
        }


def log_result(result: dict, file_path: str):
    """Log eslint-checker results to log file.

    Args:
        result: Check result dictionary
        file_path: Path to the file that was checked
    """
    log_dir = Path.home() / '.claude' / 'logs'
    log_dir.mkdir(parents=True, exist_ok=True)

    log_file = log_dir / 'eslint-checker.log'

    entry = {
        'timestamp': datetime.now().isoformat(),
        'file': file_path,
        'result': result
    }

    try:
        with open(log_file, 'a', encoding='utf-8') as f:
            f.write(json.dumps(entry) + '\n')
    except (IOError, OSError):
        pass


def main():
    """Main entry point for eslint-checker hook."""
    data = parse_hook_input()

    # Extract file path from tool_input (actual Claude Code format)
    tool_input = data.get('tool_input', {})
    file_path = (
        tool_input.get('file_path') or
        tool_input.get('path') or
        data.get('file_path') or
        data.get('path') or
        ''
    )

    if not file_path:
        print(json.dumps({'success': True, 'skipped': True, 'reason': 'no file path'}))
        sys.exit(0)

    # Check if file is JavaScript/TypeScript
    if not file_path.endswith(('.ts', '.tsx', '.js', '.jsx')):
        print(json.dumps({'success': True, 'skipped': True, 'reason': 'not a JS/TS file'}))
        sys.exit(0)

    # Find project directory (where ESLint config would be)
    file_path_obj = Path(file_path).resolve()
    project_dir = file_path_obj.parent

    # Try to find ESLint config
    eslint_config = find_eslint_config(project_dir)

    if not eslint_config:
        # Check parent directories
        temp_dir = project_dir
        while temp_dir != temp_dir.parent:
            eslint_config = find_eslint_config(temp_dir)
            if eslint_config:
                project_dir = temp_dir
                break
            temp_dir = temp_dir.parent

    # Run ESLint check
    result = run_eslint_check(str(file_path_obj), project_dir)

    # Add hook identifier
    result['hook'] = 'eslint-checker'

    # Log result
    log_result(result, file_path)

    # Always exit cleanly - PostToolUse will handle displaying errors
    print(json.dumps(result))
    sys.exit(0)


if __name__ == '__main__':
    main()
