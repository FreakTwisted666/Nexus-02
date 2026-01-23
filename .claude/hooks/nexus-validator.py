#!/usr/bin/env python3
"""NEXUS Fleet Management Code Quality Validator Hook.

Enforces NEXUS coding standards across all code modifications.

Critical Violations (Blocking):
- No 'var' keyword (use const/let)
- No 'any' type (use explicit types)
- No @ts-ignore without justification
- Genkit flows must have Zod schemas

Warnings (Non-Blocking):
- Convex queries missing companyId filter
- Convex mutations missing audit logging
- Genkit flows missing workflow logging
- Mobile apps using inline styles instead of NativeWind
- Missing Lucide icon imports
"""

import json
import re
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


def read_file_content(file_path: str) -> str:
    """Read file content for validation.

    Args:
        file_path: Path to the file

    Returns:
        File content as string, empty string if read fails
    """
    try:
        path = Path(file_path)
        if path.exists():
            with open(path, 'r', encoding='utf-8') as f:
                return f.read()
    except (IOError, OSError):
        pass
    return ''


class NEXUSValidator:
    """Validates NEXUS Fleet Management coding standards."""

    def __init__(self, content: str, file_path: str):
        self.content = content
        self.file_path = file_path
        self.lines = content.split('\n') if content else []
        self.violations = []
        self.warnings = []

    def check_var_keyword(self) -> None:
        """Check for forbidden 'var' keyword."""
        for i, line in enumerate(self.lines, 1):
            # Skip comments
            stripped = line.strip()
            if stripped.startswith('//') or stripped.startswith('*'):
                continue
            if re.search(r'\bvar\s+[a-zA-Z]', line):
                self.violations.append({
                    'line': i,
                    'code': 'VAR_KEYWORD',
                    'message': "Forbidden 'var' keyword. Use 'const' or 'let'."
                })

    def check_any_type(self) -> None:
        """Check for 'any' type usage."""
        for i, line in enumerate(self.lines, 1):
            # Skip comments
            stripped = line.strip()
            if stripped.startswith('//') or stripped.startswith('*'):
                continue

            # Allow 'any[]' but not standalone 'any'
            if ': any' in line or ':any' in line:
                if 'any[]' not in line and 'any[' not in line:
                    self.violations.append({
                        'line': i,
                        'code': 'ANY_TYPE',
                        'message': "Forbidden 'any' type. Use explicit type or 'unknown'."
                    })

    def check_ts_ignore(self) -> None:
        """Check for @ts-ignore without justification."""
        for i, line in enumerate(self.lines, 1):
            if '@ts-ignore' in line:
                if 'explain' not in line.lower() and 'reason' not in line.lower():
                    self.violations.append({
                        'line': i,
                        'code': 'TS_IGNORE',
                        'message': "@ts-ignore without justification. Use @ts-expect-error with reason."
                    })

    def check_convex_companyid(self) -> None:
        """Check Convex queries for companyId filtering."""
        if '/convex/' not in self.file_path.replace('\\', '/'):
            return

        in_query_function = False
        query_name = ''

        for i, line in enumerate(self.lines, 1):
            if 'export const' in line and 'query' in line:
                in_query_function = True
                match = re.search(r'export\s+const\s+(\w+)', line)
                query_name = match.group(1) if match else ''

            if in_query_function and 'companyId' in line:
                in_query_function = False

            if in_query_function and 'return' in line and 'companyId' not in self.content:
                self.warnings.append({
                    'line': i,
                    'code': 'COMPANY_ID',
                    'message': f"Query '{query_name}' may be missing companyId filter (multi-tenancy)."
                })
                in_query_function = False

    def check_convex_audit_logging(self) -> None:
        """Check Convex mutations for audit logging."""
        if '/convex/' not in self.file_path.replace('\\', '/'):
            return

        has_mutation = any('export const' in line and 'mutation' in line for line in self.lines)
        has_audit = 'logAudit' in self.content or 'audit_logs' in self.content

        if has_mutation and not has_audit and 'delete' not in self.file_path.lower():
            self.warnings.append({
                'line': 0,
                'code': 'AUDIT_LOG',
                'message': "Mutation detected without audit logging call (logAudit)."
            })

    def check_genkit_zod(self) -> None:
        """Check Genkit flows have Zod schemas."""
        if '/ai/flows/' not in self.file_path.replace('\\', '/'):
            return

        has_flow = 'ai.defineFlow' in self.content or 'defineFlow' in self.content
        has_zod = (
            'z.object(' in self.content or
            'z.array(' in self.content or
            'z.string(' in self.content or
            'z.number(' in self.content
        )

        if has_flow and not has_zod:
            self.violations.append({
                'line': 0,
                'code': 'GENKIT_ZOD',
                'message': "Genkit flow missing Zod schema for input/output validation."
            })

    def check_genkit_logging(self) -> None:
        """Check Genkit flows log to ai_workflow_runs."""
        if '/ai/flows/' not in self.file_path.replace('\\', '/'):
            return

        has_ai_call = 'generate(' in self.content or 'flowContext' in self.content
        has_logging = 'ai_workflow_runs' in self.content or 'logMutation' in self.content

        if has_ai_call and not has_logging:
            self.warnings.append({
                'line': 0,
                'code': 'GENKIT_LOG',
                'message': "AI flow call missing workflow execution logging to ai_workflow_runs."
            })

    def check_inline_styles(self) -> None:
        """Check for inline styles (should use NativeWind)."""
        if '/apps/' not in self.file_path.replace('\\', '/'):
            return

        for i, line in enumerate(self.lines, 1):
            if 'style={{' in line and 'className=' not in line:
                self.warnings.append({
                    'line': i,
                    'code': 'INLINE_STYLE',
                    'message': "Inline style detected. Use NativeWind className instead."
                })

    def check_lucide_imports(self) -> None:
        """Check Lucide icon imports."""
        if '/apps/' not in self.file_path.replace('\\', '/'):
            return

        has_icon_import = any(
            'lucide-react-native' in line or 'lucide-react' in line
            for line in self.lines
        )

        # Check for Lucide icon pattern: <IconName size={...} />
        has_icons = re.search(r'<[A-Z][a-zA-Z]+\s+size=', self.content)

        if has_icons and not has_icon_import:
            self.warnings.append({
                'line': 0,
                'code': 'LUCIDE_IMPORT',
                'message': "Lucide icons detected but lucide-react-native import not found."
            })

    def validate(self) -> dict:
        """Run all validation checks.

        Returns:
            Dictionary with validation results
        """
        # Critical violations (blocking)
        self.check_var_keyword()
        self.check_any_type()
        self.check_ts_ignore()
        self.check_genkit_zod()

        # Warnings (non-blocking)
        self.check_convex_companyid()
        self.check_convex_audit_logging()
        self.check_genkit_logging()
        self.check_inline_styles()
        self.check_lucide_imports()

        return {
            'violations': self.violations,
            'warnings': self.warnings,
            'violation_count': len(self.violations),
            'warning_count': len(self.warnings)
        }


def log_result(result: dict, file_path: str):
    """Log validation results to log file.

    Args:
        result: Validation result dictionary
        file_path: Path to the file that was validated
    """
    log_dir = Path.home() / '.claude' / 'logs'
    log_dir.mkdir(parents=True, exist_ok=True)

    log_file = log_dir / 'nexus-validator.log'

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
    """Main entry point for nexus-validator hook."""
    data = parse_hook_input()

    # Extract file path
    tool_input = data.get('tool_input', {})
    file_path = (
        tool_input.get('file_path') or
        tool_input.get('path') or
        data.get('file_path') or
        data.get('path') or
        ''
    )

    # Extract tool name
    tool_name = (
        data.get('tool_name') or
        data.get('tool') or
        data.get('name') or
        'unknown'
    )

    if not file_path:
        print(json.dumps({'success': True, 'skipped': True, 'reason': 'no file path'}))
        sys.exit(0)

    # Skip non-code files
    if not file_path.endswith(('.ts', '.tsx', '.js', '.jsx')):
        print(json.dumps({'success': True, 'skipped': True, 'reason': 'not a code file'}))
        sys.exit(0)

    # Read file content
    content = read_file_content(file_path)

    # Run validation
    validator = NEXUSValidator(content, file_path)
    validation_result = validator.validate()

    # Build response
    has_violations = validation_result['violation_count'] > 0
    has_warnings = validation_result['warning_count'] > 0

    result = {
        'success': not has_violations,
        'hook': 'nexus-validator',
        'file_path': file_path,
        'tool': tool_name,
        'has_violations': has_violations,
        'has_warnings': has_warnings,
        **validation_result
    }

    # Log result
    log_result(result, file_path)

    # Print formatted output to stderr for visibility
    if has_violations:
        print(f"\n🚫 NEXUS VALIDATION FAILED: {file_path}", file=sys.stderr)
        for v in validation_result['violations']:
            line_info = f"Line {v['line']}: " if v.get('line') else ""
            print(f"   ❌ {line_info}{v['message']} [{v['code']}]", file=sys.stderr)
        print("\n   These violations MUST be fixed before proceeding.", file=sys.stderr)

    if has_warnings:
        print(f"\n⚠️  NEXUS VALIDATION WARNINGS: {file_path}", file=sys.stderr)
        for w in validation_result['warnings']:
            line_info = f"Line {w['line']}: " if w.get('line') else ""
            print(f"   ⚠️  {line_info}{w['message']} [{w['code']}]", file=sys.stderr)

    if not has_violations and not has_warnings:
        print(f"\n✅ NEXUS VALIDATION PASSED: {file_path}", file=sys.stderr)

    # Return JSON response
    print(json.dumps(result))

    # Exit with error code if violations found (BLOCKING)
    if has_violations:
        sys.exit(2)

    sys.exit(0)


if __name__ == '__main__':
    main()
