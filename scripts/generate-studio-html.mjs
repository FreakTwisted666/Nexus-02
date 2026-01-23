import fs from 'fs';
import path from 'path';

function getFiles(dir, allFiles = {}) {
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const relPath = path.relative(process.cwd(), fullPath).replace(/\\/g, '/');
    
    // Skip ignored patterns
    if (relPath.match(/(^|\/)node_modules($|\/)/) ||
        relPath.match(/(^|\/)\.git($|\/)/) ||
        relPath.match(/(^|\/)\.expo($|\/)/) ||
        relPath.match(/(^|\/)\.agent($|\/)/) ||
        relPath.match(/(^|\/)\.agentos($|\/)/) ||
        relPath.match(/(^|\/)\.gemini($|\/)/) ||
        relPath.match(/(^|\/)test-results($|\/)/) ||
        relPath.match(/(^|\/)coverage($|\/)/) ||
        relPath.match(/(^|\/)dist($|\/)/) ||
        relPath.match(/(^|\/)build($|\/)/) ||
        relPath.match(/\.(png|jpg|jpeg|gif|ico|pdf|zip|exe|dll)$/i)) {
      continue;
    }
    
    if (fs.statSync(fullPath).isDirectory()) {
      getFiles(fullPath, allFiles);
    } else {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        allFiles[relPath] = content;
      } catch (e) {
        // Skip binary or unreadable files
      }
    }
  }
  return allFiles;
}

console.log('Scanning project files...');
const projectFiles = getFiles('.');

// Add IDX configuration to ensure the UI can be visualized
if (!projectFiles['.idx/dev.nix']) {
  projectFiles['.idx/dev.nix'] = `
{ pkgs, ... }: {
  channel = "stable-24.05";
  packages = [
    pkgs.nodejs_20
  ];
  idx.previews = {
    enable = true;
    previews = {
      web = {
        command = ["npm", "run", "dev", "--", "--port", "$PORT", "--host", "0.0.0.0"];
        cwd = "apps/nexus";
        manager = "web";
      };
    };
  };
}
  `.trim();
}

const fileCount = Object.keys(projectFiles).length;
const totalSize = JSON.stringify(projectFiles).length;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NEXUS - Export to Firebase Studio</title>
    <style>
        body {
            font-family: -apple-system, system-ui, sans-serif;
            background-color: #0f172a;
            color: #f8fafc;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
        }
        .card {
            background: #1e293b;
            padding: 3rem;
            border-radius: 1.5rem;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
            max-width: 600px;
            width: 90%;
            text-align: center;
            border: 1px solid #334155;
        }
        h1 { color: #38bdf8; margin-top: 0; font-size: 2.5rem; }
        .stats {
            display: flex;
            justify-content: center;
            gap: 2rem;
            margin: 2rem 0;
            padding: 1rem;
            background: #0f172a;
            border-radius: 0.75rem;
        }
        .stat-item { display: flex; flex-direction: column; }
        .stat-val { font-size: 1.5rem; font-weight: bold; color: #f1f5f9; }
        .stat-lbl { font-size: 0.75rem; color: #94a3b8; text-transform: uppercase; }
        .btn {
            background-color: #0ea5e9;
            color: white;
            border: none;
            padding: 1rem 2rem;
            border-radius: 0.75rem;
            font-size: 1.1rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            width: 100%;
        }
        .btn:hover { background-color: #0284c7; transform: translateY(-2px); }
        .status { margin-top: 1.5rem; font-size: 0.875rem; color: #64748b; }
    </style>
</head>
<body>
    <div class="card">
        <h1>NEXUS</h1>
        <p>Your entire application is ready for the cloud.</p>
        
        <div class="stats">
            <div class="stat-item">
                <span class="stat-val">${fileCount}</span>
                <span class="stat-lbl">Files</span>
            </div>
            <div class="stat-item">
                <span class="stat-val">${(totalSize / 1024 / 1024).toFixed(2)} MB</span>
                <span class="stat-lbl">Size</span>
            </div>
        </div>

        <button id="launchBtn" class="btn">Launch NEXUS in Firebase Studio</button>
        <div id="status" class="status">Click the button to start the upload...</div>
    </div>

    <script type="module">
        import * as FirebaseStudio from 'https://cdn.jsdelivr.net/npm/@firebase-studio/open-sdk@0.1.2/dist/index.js';

        const files = ${JSON.stringify(projectFiles)};
        const btn = document.getElementById('launchBtn');
        const status = document.getElementById('status');

        btn.onclick = () => {
            btn.disabled = true;
            btn.innerText = "Uploading...";
            status.innerText = "Redirecting to studio.firebase.google.com...";
            
            try {
                FirebaseStudio.newAdhocWorkspace({ 
                    files,
                    settings: { baselineEnvironment: 'node' }
                }, { newWindow: false });
            } catch (e) {
                console.error(e);
                status.style.color = "#ef4444";
                status.innerText = "Error: " + e.message;
                btn.disabled = false;
                btn.innerText = "Try Again";
            }
        };

        // Auto-launch after 1.5s
        setTimeout(() => {
            if (!btn.disabled) btn.click();
        }, 1500);
    </script>
</body>
</html>`;

fs.writeFileSync('open-in-studio.html', html);
console.log(`\n✅ SUCCESS: open-in-studio.html generated with ${fileCount} files.`);
console.log(`Total payload size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);
