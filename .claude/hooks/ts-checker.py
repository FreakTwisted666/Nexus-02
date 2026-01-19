#!/usr/bin/env python3
"""TypeScript Type Checker Hook.

This hook runs after TypeScript file edits (Write/Edit on .ts/.tsx files).
It finds tsconfig.json and runs `tsc --noEmit` to check for type errors.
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


def find_tsconfig(start_dir: Path) -> Path | None:
    """Find tsconfig.json by searching upward from start_dir.

    Args:
        start_dir: Directory to start searching from

    Returns:
        Path to tsconfig.json if found, None otherwise
    """
    current = start_dir
    while current != current.parent:
        tsconfig = current / 'tsconfig.json'
        if tsconfig.exists():
            return tsconfig
        current = current.parent
    return None


def parse_tsc_output(output: str, file_path: str) -> list:
    """Parse tsc output and extract error information.

    Args:
        output: Raw tsc output
        file_path: Path to the file being checked

    Returns:
        List of error dictionaries
    """
    errors = []
    for line in output.split('\n'):
        # tsc output format: file(line,column): error TScode: message
        # Example: src/file.ts(42,5): error TS2322: Type 'string' is not assignable to type 'number'
        if 'error TS' in line:
            try:
                # Extract file path, line, column
                parts = line.split('(')
                if len(parts) < 2:
                    continue

                file_part = parts[0].strip()
                rest = parts[1].split(')')

                if len(rest) < 2:
                    continue

                line_col = rest[0].split(',')
                line = int(line_col[0]) if len(line_col) > 0 else 0
                column = int(line_col[1]) if len(line_col) > 1 else 0

                # Extract error code and message
                error_part = rest[1]
                if 'error TS' in error_part:
                    # error_part format: ": error TS2322: Type 'string'..."
                    # 'error TS' = 8 chars (e,r,r,o,r, ,T,S), we need to skip it to get to number
                    ts_start = error_part.index('error TS') + 8  # Skip 'error TS' to get to number
                    ts_end = error_part.index(':', ts_start)
                    error_code = f"TS{error_part[ts_start:ts_end]}"
                    error_message = error_part[ts_end + 1:].strip()

                    errors.append({
                        'file': file_part,
                        'line': line,
                        'column': column,
                        'code': error_code,
                        'message': error_message
                    })
            except (ValueError, IndexError):
                continue

    return errors


def run_tsc_check(tsconfig_dir: Path, file_path: str) -> dict:
    """Run tsc --noEmit on the specific file and parse the results.

    Args:
        tsconfig_dir: Directory containing tsconfig.json
        file_path: Path to the file being checked

    Returns:
        Dictionary with check results
    """
    # Determine the tsc command to use
    # Priority: local node_modules/.bin/tsc > npx tsc > tsc
    tsc_cmd = None

    # Check for local tsc in node_modules
    local_tsc = tsconfig_dir / 'node_modules' / '.bin' / 'tsc'
    if local_tsc.exists():
        tsc_cmd = [str(local_tsc)]
    # On Windows, also check for tsc.cmd
    elif (tsconfig_dir / 'node_modules' / '.bin' / 'tsc.cmd').exists():
        tsc_cmd = [str(tsconfig_dir / 'node_modules' / '.bin' / 'tsc.cmd')]
    # Fallback to npx which will find the local tsc
    else:
        tsc_cmd = ['npx', '-y', 'tsc']

    # Check ONLY the specific file (use --noConfig to avoid loading other files)
    # Use inline compiler options instead of tsconfig to avoid checking entire directory
    tsc_cmd.extend([
        '--noEmit',
        '--strict',
        '--skipLibCheck',
        '--noUnusedLocals',
        '--noUnusedParameters',
        str(file_path)
    ])

    try:
        result = subprocess.run(
            tsc_cmd,
            cwd=tsconfig_dir,
            capture_output=True,
            text=True,
            timeout=30,
            shell=True if os.name == 'nt' else False  # Windows needs shell for .cmd files
        )

        errors = parse_tsc_output(result.stdout + result.stderr, file_path)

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
            'errors': [{'code': 'TIMEOUT', 'message': 'tsc check timed out after 30 seconds'}]
        }
    except FileNotFoundError:
        return {
            'success': False,
            'has_errors': True,
            'error_count': 1,
            'errors': [{'code': 'NOT_FOUND', 'message': 'tsc not found in PATH or node_modules'}]
        }
    except Exception as e:
        return {
            'success': False,
            'has_errors': True,
            'error_count': 1,
            'errors': [{'code': 'ERROR', 'message': str(e)}]
        }


def log_result(result: dict, file_path: str):
    """Log ts-checker results to log file.

    Args:
        result: Check result dictionary
        file_path: Path to the file that was checked
    """
    log_dir = Path.home() / '.claude' / 'logs'
    log_dir.mkdir(parents=True, exist_ok=True)

    log_file = log_dir / 'ts-checker.log'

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
    """Main entry point for ts-checker hook."""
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

    # Check if file is TypeScript
    if not file_path.endswith(('.ts', '.tsx')):
        print(json.dumps({'success': True, 'skipped': True, 'reason': 'not a TypeScript file'}))
        sys.exit(0)

    # Find tsconfig.json
    file_dir = Path(file_path).parent.resolve()
    tsconfig = find_tsconfig(file_dir)

    if not tsconfig:
        print(json.dumps({'success': True, 'skipped': True, 'reason': 'tsconfig.json not found'}))
        sys.exit(0)

    # Run tsc check
    result = run_tsc_check(tsconfig.parent, file_path)

    # Add hook identifier
    result['hook'] = 'ts-checker'

    # Log result
    log_result(result, file_path)

    # Always exit cleanly - PostToolUse will handle displaying errors
    print(json.dumps(result))
    sys.exit(0)


if __name__ == '__main__':
    main()
