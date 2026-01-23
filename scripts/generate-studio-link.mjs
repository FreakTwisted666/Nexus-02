import * as FirebaseStudio from '@firebase-studio/open-sdk';
import fs from 'fs';

async function generate() {
  const files = {
    'PRD.md': fs.readFileSync('docs/PRD.md', 'utf8'),
    'SPEC.md': fs.readFileSync('docs/SPEC.md', 'utf8'),
    'apps/nexus/src/services/ai.ts': fs.readFileSync('apps/nexus/src/services/ai.ts', 'utf8'),
    'package.json': fs.readFileSync('package.json', 'utf8'),
  };

  try {
    const url = FirebaseStudio.getOpenUrl({
      type: 'adhoc',
      files: files
    });

    console.log('Open NEXUS in Firebase Studio:');
    console.log(url);
  } catch (e) {
    console.error("Error generating link:", e.message);
  }
}

generate().catch(console.error);