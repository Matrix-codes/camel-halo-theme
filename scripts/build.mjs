import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const DIST_THEME = path.join(DIST_DIR, 'theme');
const ZIP_PATH = path.join(DIST_DIR, 'camel-theme.zip');
const THEME_DIRS = ['assets', 'config', 'layout', 'locales', 'sections', 'snippets', 'templates'];
const validateOnly = process.argv.includes('--validate-only');

function walkFiles(dir, extFilter = null) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extFilter));
    } else if (!extFilter || full.endsWith(extFilter)) {
      results.push(full);
    }
  }
  return results;
}

function validateTheme() {
  let errors = 0;

  // 1. Validate all theme JSON files
  for (const dirName of THEME_DIRS) {
    const jsonFiles = walkFiles(path.join(ROOT, dirName), '.json');
    for (const file of jsonFiles) {
      try {
        JSON.parse(fs.readFileSync(file, 'utf8'));
      } catch (err) {
        console.error(`Invalid JSON in ${path.relative(ROOT, file)}: ${err.message}`);
        errors++;
      }
    }
  }

  // 2. Validate section {% schema %} JSON & Liquid snippet/asset references
  const liquidFiles = THEME_DIRS.flatMap((d) => walkFiles(path.join(ROOT, d), '.liquid'));
  for (const file of liquidFiles) {
    const rel = path.relative(ROOT, file);
    const content = fs.readFileSync(file, 'utf8');

    if (rel.startsWith(`sections${path.sep}`)) {
      const match = content.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
      if (!match) {
        console.error(`Missing {% schema %} in ${rel}`);
        errors++;
      } else {
        try {
          JSON.parse(match[1]);
        } catch (err) {
          console.error(`Invalid {% schema %} JSON in ${rel}: ${err.message}`);
          errors++;
        }
      }
    }

    for (const m of content.matchAll(/\{%-?\s*render\s+['"]([^'"]+)['"]/g)) {
      const snippetPath = path.join(ROOT, 'snippets', `${m[1]}.liquid`);
      if (!fs.existsSync(snippetPath)) {
        console.error(`Missing snippet '${m[1]}' referenced in ${rel}`);
        errors++;
      }
    }

    for (const m of content.matchAll(/['"]([^'"]+\.(?:css|js))['"]\s*\|\s*asset_url/g)) {
      const assetPath = path.join(ROOT, 'assets', m[1]);
      if (!fs.existsSync(assetPath)) {
        console.error(`Missing asset '${m[1]}' referenced in ${rel}`);
        errors++;
      }
    }
  }

  if (errors > 0) {
    throw new Error(`Theme validation failed with ${errors} error(s).`);
  }
  console.log(`Validated ${liquidFiles.length} Liquid files and theme JSON configs.`);
}

async function buildDist() {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_THEME, { recursive: true });

  for (const dirName of THEME_DIRS) {
    const src = path.join(ROOT, dirName);
    const dst = path.join(DIST_THEME, dirName);
    if (fs.existsSync(src)) {
      fs.cpSync(src, dst, { recursive: true });
    }
  }

  // Minify CSS and JS assets inside dist/theme/assets
  const assetDir = path.join(DIST_THEME, 'assets');
  const assetFiles = walkFiles(assetDir);
  let totalSaved = 0;

  for (const file of assetFiles) {
    const ext = path.extname(file);
    if (ext !== '.css' && ext !== '.js') continue;
    const raw = fs.readFileSync(file, 'utf8');
    const result = await esbuild.transform(raw, {
      loader: ext.slice(1),
      minify: true,
      legalComments: 'none'
    });
    fs.writeFileSync(file, result.code, 'utf8');
    totalSaved += Buffer.byteLength(raw) - Buffer.byteLength(result.code);
  }

  // Package Shopify-ready zip archive
  if (process.platform === 'win32') {
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${path.join(DIST_THEME, '*')}' -DestinationPath '${ZIP_PATH}' -Force`
    ]);
  } else {
    execFileSync('zip', ['-rq', ZIP_PATH, '.'], { cwd: DIST_THEME });
  }

  const zipSizeKb = (fs.statSync(ZIP_PATH).size / 1024).toFixed(1);
  console.log(`Minified assets (saved ${totalSaved} bytes).`);
  console.log(`Built Shopify theme package: dist/camel-theme.zip (${zipSizeKb} KB)`);
}

async function buildIslands() {
  const entry = path.join(ROOT, 'src', 'hero-split-text.jsx');
  if (!fs.existsSync(entry)) return;

  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020'],
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': '"production"'
    },
    outfile: path.join(ROOT, 'assets', 'camel-hero-splittext.js')
  });
  console.log('Bundled React island: assets/camel-hero-splittext.js');
}

await buildIslands();
validateTheme();
if (!validateOnly) {
  await buildDist();
}
