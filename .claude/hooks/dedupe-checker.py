#!/usr/bin/env python3
"""Duplicate Code Detection Hook.

This hook runs after new file writes (Write on .ts/.tsx/.js/.jsx files).
It analyzes the new code for potential duplicates with existing code.
"""

import json
import re
import sys
from datetime import datetime
from difflib import SequenceMatcher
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


def normalize_code(code: str) -> str:
    """Normalize code for comparison by removing whitespace, comments, etc.

    Args:
        code: Raw code string

    Returns:
        Normalized code string
    """
    # Remove single-line comments
    code = re.sub(r'//.*', '', code)
    # Remove multi-line comments
    code = re.sub(r'/\*.*?\*/', '', code, flags=re.DOTALL)
    # Remove extra whitespace
    code = re.sub(r'\s+', ' ', code)
    # Remove whitespace around operators
    code = re.sub(r'\s*([=+\-*/<>!&|,;:(){}[\]])\s*', r'\1', code)
    return code.strip()


def extract_functions(code: str, file_ext: str) -> list:
    """Extract function definitions from code.

    Args:
        code: Source code string
        file_ext: File extension (.ts, .tsx, .js, .jsx)

    Returns:
        List of tuples (name, normalized_body, line_number)
    """
    functions = []

    # Match function declarations: function name(...) { ... }
    func_pattern = r'(?:function\s+(\w+)|const\s+(\w+)\s*=\s*(?:async\s+)?(?:\([^)]*\)|\w+)\s*=>|(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?function)'

    lines = code.split('\n')
    for i, line in enumerate(lines):
        match = re.search(func_pattern, line)
        if match:
            func_name = match.group(1) or match.group(2) or match.group(3)
            if func_name:
                # Get the next few lines as function body (simplified)
                body_lines = []
                brace_count = 0
                found_brace = False
                for j in range(i, min(i + 50, len(lines))):
                    body_lines.append(lines[j])
                    if '{' in lines[j]:
                        found_brace = True
                        brace_count += lines[j].count('{')
                    if '}' in lines[j]:
                        brace_count -= lines[j].count('}')
                    if found_brace and brace_count == 0:
                        break

                func_body = '\n'.join(body_lines)
                normalized = normalize_code(func_body)
                functions.append((func_name, normalized, i + 1))

    # Also extract arrow functions on single lines
    arrow_pattern = r'(\w+)\s*:\s*\((?:[^)]*)\)\s*=>'
    for i, line in enumerate(lines):
        match = re.search(arrow_pattern, line)
        if match:
            func_name = match.group(1)
            functions.append((func_name, normalize_code(line), i + 1))

    return functions


def similarity(str1: str, str2: str) -> float:
    """Calculate similarity ratio between two strings.

    Args:
        str1: First string
        str2: Second string

    Returns:
        Similarity ratio between 0 and 1
    """
    return SequenceMatcher(None, str1, str2).ratio()


def find_similar_functions(new_functions: list, existing_files: list, threshold: float = 0.85) -> list:
    """Find similar functions in existing codebase.

    Args:
        new_functions: List of (name, normalized_body, line) tuples from new code
        existing_files: List of existing file paths to check
        threshold: Minimum similarity ratio to flag as duplicate

    Returns:
        List of duplicate findings
    """
    duplicates = []

    for existing_file in existing_files:
        try:
            with open(existing_file, 'r', encoding='utf-8') as f:
                existing_code = f.read()

            file_ext = existing_file.suffix
            existing_functions = extract_functions(existing_code, file_ext)

            for new_name, new_body, new_line in new_functions:
                for existing_name, existing_body, existing_line in existing_functions:
                    # Check if names are similar
                    name_similarity = similarity(new_name.lower(), existing_name.lower())

                    # Check if bodies are similar
                    body_similarity = similarity(new_body, existing_body)

                    if name_similarity > 0.8 or body_similarity > threshold:
                        duplicates.append({
                            'new_function': new_name,
                            'new_line': new_line,
                            'existing_file': str(existing_file),
                            'existing_function': existing_name,
                            'existing_line': existing_line,
                            'name_similarity': round(name_similarity, 2),
                            'body_similarity': round(body_similarity, 2),
                            'suggestion': f'Reuse existing {existing_name}() in {existing_file} instead of creating {new_name}()'
                        })
        except (IOError, UnicodeDecodeError):
            continue

    return duplicates


def scan_project_files(target_file: Path, extensions: tuple) -> list:
    """Scan directory of the target file for similar code files only.

    Args:
        target_file: The file being checked
        extensions: Tuple of file extensions to include

    Returns:
        List of file paths
    """
    files = []
    try:
        # Only scan the parent directory of the target file (not the whole project)
        target_dir = target_file.parent
        for ext in extensions:
            files.extend(target_dir.glob(f'*{ext}'))

        # Also scan immediate subdirectories (max depth 2)
        for subdir in target_dir.iterdir():
            if subdir.is_dir() and not subdir.name.startswith('.'):
                for ext in extensions:
                    files.extend(subdir.glob(f'*{ext}'))

        # Filter out the target file itself
        files = [f for f in files if f.resolve() != target_file.resolve()]
    except Exception:
        pass

    return files


def log_result(result: dict, file_path: str):
    """Log dedupe-checker results to log file.

    Args:
        result: Check result dictionary
        file_path: Path to the file that was checked
    """
    log_dir = Path.home() / '.claude' / 'logs'
    log_dir.mkdir(parents=True, exist_ok=True)

    log_file = log_dir / 'dedupe-checker.log'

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
    """Main entry point for dedupe-checker hook."""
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

    # Get working directory
    working_dir = Path.cwd()

    # Skip duplicate checking in .claude directory itself (too many files)
    if '.claude' in str(working_dir):
        print(json.dumps({'success': True, 'skipped': True, 'reason': 'working in .claude directory'}))
        sys.exit(0)

    # Read the new code
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            new_code = f.read()
    except (IOError, UnicodeDecodeError):
        print(json.dumps({'success': True, 'skipped': True, 'reason': 'could not read file'}))
        sys.exit(0)

    # Extract functions from new code
    file_ext = Path(file_path).suffix
    new_functions = extract_functions(new_code, file_ext)

    if not new_functions:
        print(json.dumps({'success': True, 'skipped': True, 'reason': 'no functions found'}))
        sys.exit(0)

    # Scan existing project files
    existing_files = scan_project_files(working_dir, ('.ts', '.tsx', '.js', '.jsx'))
    # Exclude the file we just wrote
    existing_files = [f for f in existing_files if str(f.resolve()) != str(Path(file_path).resolve())]

    # Find similar functions
    duplicates = find_similar_functions(new_functions, existing_files)

    result = {
        'hook': 'dedupe-checker',
        'success': len(duplicates) == 0,
        'has_duplicates': len(duplicates) > 0,
        'duplicate_count': len(duplicates),
        'duplicates': duplicates
    }

    # Log result
    log_result(result, file_path)

    # Always exit cleanly - PostToolUse will handle displaying duplicates
    print(json.dumps(result))
    sys.exit(0)


if __name__ == '__main__':
    main()
