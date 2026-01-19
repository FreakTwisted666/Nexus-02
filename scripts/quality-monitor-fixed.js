const fs = require('fs');
const path = require('path');

const WATCH_DIRS = ['apps/manager/src', 'apps/driver/src', 'convex'];
const MEMORY_FILE = '.agentos/memory/quality_monitor.json';
const MAX_LOG_ENTRIES = 50; // Limit the number of log entries

// Ensure memory directory exists
const memoryDir = path.dirname(MEMORY_FILE);
if (!fs.existsSync(memoryDir)) {
    fs.mkdirSync(memoryDir, { recursive: true });
}

console.log(`Starting Nexus-02 Quality Monitor...`);

function calculateComplexity(content) {
    // Simple cyclomatic complexity approximation
    const keywords = ['if', 'else', 'while', 'for', 'case', 'catch', '&&', '\\|\\|'];
    let complexity = 1;
    keywords.forEach(kw => {
        const regex = new RegExp(`\\b${kw}\\b`, 'g');
        const matches = content.match(regex);
        if (matches) complexity += matches.length;
    });
    return complexity;
}

function processFile(filePath) {
    try {
        if (!fs.existsSync(filePath)) return; // File deleted

        const content = fs.readFileSync(filePath, 'utf8');
        const complexity = calculateComplexity(content);
        const lines = content.split('\n').length;

        const record = {
            timestamp: new Date().toISOString(),
            file: filePath,
            metrics: { complexity, lines },
            status: complexity > 15 ? 'WARNING' : 'OK'
        };

        // Read existing logs with proper error handling
        let logs = [];
        if (fs.existsSync(MEMORY_FILE)) {
            try {
                const existingContent = fs.readFileSync(MEMORY_FILE, 'utf8');
                if (existingContent.trim()) {
                    logs = JSON.parse(existingContent);
                    if (!Array.isArray(logs)) {
                        logs = []; // Reset if not an array
                    }
                }
            } catch (parseErr) {
                console.error('Error parsing log file:', parseErr);
                logs = []; // Reset on parse error
            }
        }

        // Add new record at the beginning
        logs.unshift(record);
        
        // Cap the number of entries to prevent memory growth
        if (logs.length > MAX_LOG_ENTRIES) {
            logs = logs.slice(0, MAX_LOG_ENTRIES);
        }

        // Write back to file
        try {
            fs.writeFileSync(MEMORY_FILE, JSON.stringify(logs, null, 2));
        } catch (writeErr) {
            console.error('Error writing to log file:', writeErr);
        }

    } catch (err) {
        // Log error for debugging but continue processing
        console.error('Error processing file:', filePath, err.message);
    }
}

// Process all existing files initially
function processAllExistingFiles() {
    WATCH_DIRS.forEach(dir => {
        if (!fs.existsSync(dir)) {
            console.log(`Directory does not exist: ${dir}`);
            return;
        }

        function walkDirectory(currentDir) {
            const items = fs.readdirSync(currentDir);
            
            items.forEach(item => {
                const fullPath = path.join(currentDir, item);
                const stat = fs.statSync(fullPath);
                
                if (stat.isDirectory()) {
                    walkDirectory(fullPath);
                } else if (item.endsWith('.ts') || item.endsWith('.tsx')) {
                    processFile(fullPath);
                }
            });
        }
        
        walkDirectory(dir);
    });
}

// Watch for file changes
WATCH_DIRS.forEach(dir => {
    if (!fs.existsSync(dir)) {
        console.log(`Directory does not exist: ${dir}`);
        return;
    }

    let fsWait = false;
    const watcher = fs.watch(dir, { recursive: true }, (eventType, filename) => {
        if (!filename || fsWait) return;
        if (!filename.endsWith('.ts') && !filename.endsWith('.tsx')) return;

        fsWait = true;
        setTimeout(() => { 
            fsWait = false; 
        }, 500); // Debounce

        const filePath = path.join(dir, filename);
        processFile(filePath);
    });
    
    // Handle watcher errors
    watcher.on('error', (error) => {
        console.error('File watcher error:', error);
    });
});

// Process all existing files on startup
processAllExistingFiles();

// Optional: Add periodic cleanup to prevent memory leaks
setInterval(() => {
    // Force garbage collection if available (Node.js specific)
    if (global.gc) {
        global.gc();
    }
}, 300000); // Every 5 minutes