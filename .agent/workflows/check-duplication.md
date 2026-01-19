---
description: Check for code duplication in a specific file using the existing Python hook.
---

1. Identify the absolute path of the file you want to check (TARGET_FILE).
2. Prepare the input. The script accepts a JSON file path as an argument or JSON via stdin.
   
   **Option A: Stdin (PowerShell)**
   ```powershell
   $TargetFile = "C:\Users\Twisted\Desktop\Nexus-02\apps\manager\src\screens\DashboardScreen.tsx" # Replace with your file
   $InputJson = @{ file_path = $TargetFile } | ConvertTo-Json
   $InputJson | python .claude/hooks/dedupe-checker.py
   ```

   **Option B: Temporary File**
   Create a file `input.json` with `{"file_path": "C:/..."}` and run:
   ```powershell
   python .claude/hooks/dedupe-checker.py input.json
   ```

3. Interpret the Output:
   - If `success` is `true` and `has_duplicates` is `false`, no duplicates were found.
   - If `has_duplicates` is `true`, review the `duplicates` array for suggestions.
