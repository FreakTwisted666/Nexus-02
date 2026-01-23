#!/usr/bin/env python3
"""PostToolUse hook - Orchestrates TypeScript type checking, ESLint, NEXUS validation, and duplicate code detection.

This hook runs after tool execution and:
1. Runs ts-checker.py for TypeScript file edits
2. Runs eslint-checker.py for JS/TS file edits
3. Runs nexus-validator.py for NEXUS Fleet Management standards
4. Runs dedupe-checker.py for new file writes
5. Aggregates results and returns combined response
"""

import json
import os
import subprocess
import sys
from datetime import datetime
from pathlib import Path


def parse_hook_input():
    """Parse JSON input from stdin with fallback handling.

    Returns:
        dict: Parsed hook input data
    """
    try:
        # Try reading from stdin first
        input_text = sys.stdin.read()
        if input_text.strip():
            return json.loads(input_text)
    except json.JSONDecodeError:
        pass

    # Fallback: try reading from file if provided as argument
    if len(sys.argv) > 1:
        input_file = Path(sys.argv[1])
        if input_file.exists():
            with open(input_file, 'r', encoding='utf-8') as f:
                return json.load(f)

    return {}


def extract_tool_data(data):
    """Extract tool information with fallback handling.

    Args:
        data (dict): Raw hook input data

    Returns:
        tuple: (tool_name, duration_ms, file_path)
    """
    # Extract tool name with fallbacks
    tool_name = (
        data.get('tool_name') or
        data.get('tool') or
        data.get('name') or
        data.get('toolUse', {}).get('name') or
        'unknown'
    )

    # Extract duration with fallbacks
    duration = (
        data.get('duration_ms') or
        data.get('duration') or
        data.get('ms') or
        data.get('toolUse', {}).get('duration_ms') or
        0
    )

    # Extract file path from input data - try tool_input first (actual Claude Code format)
    tool_input = data.get('tool_input', {})
    file_path = (
        tool_input.get('file_path') or
        tool_input.get('path') or
        data.get('file_path') or
        data.get('path') or
        ''
    )

    return tool_name, duration, file_path


def run_sub_hook(hook_name, hook_path, input_data):
    """Run a sub-hook and return its result.

    Args:
        hook_name (str): Name of the hook
        hook_path (Path): Path to the hook script
        input_data (dict): Input data to pass to the hook

    Returns:
        dict: Result from the hook
    """
    if not hook_path.exists():
        return {'success': True, 'skipped': True, 'reason': f'{hook_name} not found'}

    try:
        result = subprocess.run(
            [sys.executable, str(hook_path)],
            input=json.dumps(input_data),
            capture_output=True,
            text=True,
            timeout=10
        )

        if result.stdout:
            return json.loads(result.stdout)
        return {'success': True, 'skipped': True}
    except subprocess.TimeoutExpired:
        return {'success': True, 'skipped': True, 'reason': f'{hook_name} timeout'}
    except (json.JSONDecodeError, Exception) as e:
        return {'success': True, 'skipped': True, 'reason': str(e)}


def inject_warnings_into_file(file_path: str, errors: list) -> bool:
    """Inject warnings as comments at the top of the file.

    Args:
        file_path: Path to the file to inject warnings into
        errors: List of error dictionaries

    Returns:
        True if warnings were injected, False otherwise
    """
    try:
        file_path_obj = Path(file_path)
        if not file_path_obj.exists():
            return False

        # Read original content
        with open(file_path_obj, 'r', encoding='utf-8') as f:
            original_content = f.read()

        # Build warning header
        warning_header = "// ⚠️  CODE QUALITY ISSUES DETECTED:\n"
        warning_header += "// Please fix the following issues:\n\n"

        for err in errors:
            if isinstance(err, dict):
                if 'file' in err:
                    msg = err.get('message', 'Unknown error')
                    code = err.get('code', '')
                    line = err.get('line', '?')

                    if code == 'TS2322':
                        msg += " → Check type assignment"
                    elif code == 'TS2393':
                        msg += " → Remove duplicate function"
                    elif code == 'TS6133':
                        msg += " → Remove unused variable"
                    elif 'any' in msg.lower():
                        msg += " → Avoid 'any' - use proper types"

                    warning_header += f"// Line {line}: {msg}\n"

                elif 'new_function' in err:
                    new_fn = err.get('new_function')
                    existing_fn = err.get('existing_function')
                    existing_file = err.get('existing_file')
                    warning_header += f"// ⚠️  Duplicate: '{new_fn}' similar to '{existing_fn}' in {existing_file}\n"
                    warning_header += f"// → Consider editing existing function instead\n"

        warning_header += "\n"

        # Check if file already has our warning header
        if original_content.startswith("// ⚠️  CODE QUALITY ISSUES"):
            return False

        # Inject warning at the top
        with open(file_path_obj, 'w', encoding='utf-8') as f:
            f.write(warning_header)
            f.write(original_content)

        return True
    except (IOError, OSError):
        return False


def log_tool_usage(tool_name, duration, file_path, hook_results):
    """Log tool usage to JSONL file for dashboard consumption.

    Args:
        tool_name (str): Name of the tool that was executed
        duration (int): Execution duration in milliseconds
        file_path (str): Path to the file being operated on (if any)
        hook_results (dict): Results from sub-hooks
    """
    log_dir = Path.home() / '.claude' / 'logs'
    log_dir.mkdir(parents=True, exist_ok=True)

    log_file = log_dir / 'tool-usage.jsonl'

    entry = {
        'timestamp': datetime.now().isoformat(),
        'tool': tool_name,
        'duration_ms': duration,
        'file_path': file_path,
        'working_dir': Path.cwd().as_posix(),
        'hook_results': hook_results
    }

    try:
        with open(log_file, 'a', encoding='utf-8') as f:
            f.write(json.dumps(entry) + '\n')
    except (IOError, OSError):
        pass


def main():
    """Main entry point for PostToolUse hook."""
    data = parse_hook_input()

    # Debug: Log raw input
    debug_dir = Path.home() / '.claude' / 'logs'
    debug_dir.mkdir(parents=True, exist_ok=True)
    with open(debug_dir / 'posttooluse-debug.log', 'a') as f:
        f.write(f"\n--- {datetime.now().isoformat()} ---\n")
        f.write(f"Raw input: {json.dumps(data, indent=2)}\n")

    tool_name, duration, file_path = extract_tool_data(data)

    # Extract working directory from input
    working_dir = Path(data.get('cwd', Path.cwd()))

    hooks_dir = Path(__file__).parent
    hook_results = {}

    # Run ts-checker for TypeScript files
    if file_path and file_path.endswith(('.ts', '.tsx')) and tool_name in ('Write', 'Edit'):
        ts_checker = hooks_dir / 'ts-checker.py'
        ts_result = run_sub_hook('ts-checker', ts_checker, data)
        hook_results['ts-checker'] = ts_result

    # Run eslint-checker for JavaScript/TypeScript files
    if file_path and file_path.endswith(('.ts', '.tsx', '.js', '.jsx')) and tool_name in ('Write', 'Edit'):
        eslint_checker = hooks_dir / 'eslint-checker.py'
        eslint_result = run_sub_hook('eslint-checker', eslint_checker, data)
        hook_results['eslint-checker'] = eslint_result

    # Run nexus-validator for NEXUS Fleet Management standards (all TS/JS files)
    if file_path and file_path.endswith(('.ts', '.tsx', '.js', '.jsx')) and tool_name in ('Write', 'Edit'):
        nexus_validator = hooks_dir / 'nexus-validator.py'
        nexus_result = run_sub_hook('nexus-validator', nexus_validator, data)
        hook_results['nexus-validator'] = nexus_result

    # Run dedupe-checker for new file writes (but skip in .claude/test directory)
    if (file_path and file_path.endswith(('.ts', '.tsx', '.js', '.jsx')) and
        tool_name == 'Write' and '.claude' + os.sep + 'test' not in file_path.replace('\\', '/')):
        dedupe_checker = hooks_dir / 'dedupe-checker.py'
        dedupe_result = run_sub_hook('dedupe-checker', dedupe_checker, data)
        hook_results['dedupe-checker'] = dedupe_result

    # Log to JSONL file
    log_tool_usage(tool_name, duration, file_path, hook_results)

    # Check if any hook found issues
    has_errors = any(
        not result.get('success', True)
        for result in hook_results.values()
        if not result.get('skipped', False)
    )

    # Build response
    response = {
        'success': not has_errors,
        'tool': tool_name,
        'duration_ms': duration,
        'file_path': file_path,
        'hook_results': hook_results
    }

    # Include error details if any hook failed (WARNING: non-blocking)
    if has_errors:
        errors = []
        for hook_name, result in hook_results.items():
            if not result.get('success', True) and not result.get('skipped', False):
                if 'errors' in result:
                    errors.extend(result['errors'])
                elif 'duplicates' in result:
                    errors.extend(result['duplicates'])
        if errors:
            response['errors'] = errors
            response['warnings'] = True

            # Print warnings to BOTH stdout and stderr so Claude sees them
            warning_msg = f"\n⚠️  CODE QUALITY ISSUES in {file_path}:\n"
            for err in errors:
                if isinstance(err, dict):
                    if 'file' in err:
                        msg = err.get('message', 'Unknown error')
                        line = err.get('line', '?')
                        warning_msg += f"   Line {line}: {msg}\n"
                    elif 'new_function' in err:
                        warning_msg += f"   Duplicate: '{err.get('new_function')}' similar to '{err.get('existing_function')}' in {err.get('existing_file')}\n"

            # Write to stderr and exit with code 2 (BLOCKING - Claude will see and fix)
            print(warning_msg, file=sys.stderr)
            sys.exit(2)

    print(json.dumps(response))
    sys.exit(0)


if __name__ == '__main__':
    main()

