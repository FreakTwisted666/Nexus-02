const fs = require('fs');
const path = require('path');

const WATCH_DIRS = ['apps/manager/src', 'apps/driver/src', 'convex'];
const MEMORY_FILE = '.agentos/memory/quality_monitor.json';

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

        // Append to log (or read-modify-write for a single state object)
        let logs = [];
        if (fs.existsSync(MEMORY_FILE)) {
            try { logs = JSON.parse(fs.readFileSync(MEMORY_FILE, 'utf8')); } catch(e) {}
        }
        if (!Array.isArray(logs)) logs = [];
        
        logs.unshift(record); // Add new at top
        if (logs.length > 50) logs = logs.slice(0, 50); // Keep last 50
        
        fs.writeFileSync(MEMORY_FILE, JSON.stringify(logs, null, 2));
        // We don't log to console here to keep the background process quiet
        
    } catch (err) {
        // Silent fail in background
    }
}

WATCH_DIRS.forEach(dir => {
    if (!fs.existsSync(dir)) {
        return;
    }
    
    let fsWait = false;
    fs.watch(dir, { recursive: true }, (eventType, filename) => {
        if (!filename || fsWait) return;
        if (!filename.endsWith('.ts') && !filename.endsWith('.tsx')) return;
        
        fsWait = true;
        setTimeout(() => { fsWait = false; }, 500); // Debounce
        
        const filePath = path.join(dir, filename);
        processFile(filePath);
    });
});
