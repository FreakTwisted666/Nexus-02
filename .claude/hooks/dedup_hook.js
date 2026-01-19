// hooks/dedup_hook.js
// Simple duplicate code detection using function name matching
// No AI dependency - fast and reliable

const readline = require('readline');
const fs = require('fs').promises;
const path = require('path');

// Directories to watch for duplicates (project-wide)
const WATCH_DIRECTORIES = [
  'convex', 'apps', 'ai', 'src', 'lib', 'utils', 'services', 'components', 'hooks', 'screens'
];

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

let input = '';
rl.on('line', (line) => {
  input += line;
});

rl.on('close', async () => {
  try {
    const data = JSON.parse(input);
    const tool_name = data.tool_name || data.tool || '';
    const tool_input = data.tool_input || {};
    const cwd = data.cwd || process.cwd();

    // Only check Write/Edit operations (Claude uses capitals)
    if (!['Write', 'Edit', 'write', 'edit'].includes(tool_name)) {
      process.exit(0);
      return;
    }

    const filePath = tool_input.file_path || tool_input.path || '';

    // Only check JS/TS files
    if (!filePath || !filePath.match(/\.(ts|tsx|js|jsx)$/)) {
      process.exit(0);
      return;
    }

    // Check if file is in any watched directory
    const isWatched = WATCH_DIRECTORIES.some(dir => filePath.includes(dir));
    if (!isWatched) {
      process.exit(0);
      return;
    }

    // Get the absolute path
    const absPath = path.isAbsolute(filePath) ? filePath : path.join(cwd, filePath);

    // Read the new/modified file content
    let newContent;
    try {
      newContent = await fs.readFile(absPath, 'utf8');
    } catch (e) {
      // File doesn't exist yet or can't be read - skip
      process.exit(0);
      return;
    }

    // Extract function names from new content
    const newFunctions = extractFunctionNames(newContent);
    if (newFunctions.length === 0) {
      process.exit(0);
      return;
    }

    // Get watched directory that contains this file
    const watchedDir = WATCH_DIRECTORIES.find(dir => filePath.includes(dir));
    const watchedDirPath = path.join(cwd, watchedDir);

    // Get all existing files in the watched directory
    const existingFiles = await getExistingFiles(watchedDirPath, absPath);

    if (existingFiles.length === 0) {
      process.exit(0);
      return;
    }

    // Check for duplicates using function name matching
    const duplicates = findDuplicateFunctions(newFunctions, existingFiles);

    if (duplicates.length > 0) {
      const dup = duplicates[0];
      console.error(`
DUPLICATE CODE DETECTED!

The function "${dup.functionName}" in ${path.basename(absPath)} already exists.

Existing file: ${dup.existingFile}

Please reuse the existing function instead of creating a duplicate.
      `.trim());
      process.exit(2); // Block the operation
    }

    process.exit(0); // Allow the operation

  } catch (error) {
    // Log error but don't block
    console.error(`Dedup hook error: ${error.message}`);
    process.exit(0);
  }
});

function extractFunctionNames(code) {
  const functions = new Set();

  // Match: function name(...), export function name(...), async function name(...)
  const funcRegex = /(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(/g;
  let match;
  while ((match = funcRegex.exec(code)) !== null) {
    functions.add(match[1]);
  }

  // Match: const name = (...) =>, const name = async (...) =>
  const arrowRegex = /(?:export\s+)?const\s+(\w+)\s*=\s*(?:async\s+)?(?:\([^)]*\)|[a-zA-Z_]\w*)\s*=>/g;
  while ((match = arrowRegex.exec(code)) !== null) {
    functions.add(match[1]);
  }

  // Match: const name = function(...), const name = async function(...)
  const constFuncRegex = /(?:export\s+)?const\s+(\w+)\s*=\s*(?:async\s+)?function\s*\(/g;
  while ((match = constFuncRegex.exec(code)) !== null) {
    functions.add(match[1]);
  }

  // Filter out common false positives
  const ignore = ['if', 'for', 'while', 'switch', 'catch', 'try', 'return'];
  return [...functions].filter(f => !ignore.includes(f));
}

function findDuplicateFunctions(newFunctions, existingFiles) {
  const duplicates = [];

  for (const file of existingFiles) {
    const existingFunctions = extractFunctionNames(file.content);

    for (const funcName of newFunctions) {
      if (existingFunctions.includes(funcName)) {
        duplicates.push({
          functionName: funcName,
          existingFile: file.path
        });
      }
    }
  }

  return duplicates;
}

async function getExistingFiles(directory, excludePath) {
  const files = [];

  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);

      // Skip the file being written and common directories
      if (fullPath === excludePath ||
        entry.name === 'node_modules' ||
        entry.name.startsWith('.')) {
        continue;
      }

      if (entry.isDirectory()) {
        const subFiles = await getExistingFiles(fullPath, excludePath);
        files.push(...subFiles);
      } else if (entry.name.match(/\.(ts|tsx|js|jsx)$/)) {
        try {
          const content = await fs.readFile(fullPath, 'utf8');
          files.push({ path: fullPath, content });
        } catch (e) {
          // Skip unreadable files
        }
      }
    }
  } catch (e) {
    // Directory doesn't exist or can't be read
  }

  return files;
}
