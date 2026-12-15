import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { Liquid } from 'liquidjs';

const ROOT = process.cwd();
const PORT = Number(process.env.PORT || 3000);

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function svgDataUrl(svg) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

function makePreviewPartImage(index) {
  // 400x500 shared canvas layers aligned in assembled position
  const layers = [
    // 0: Threaded Steel Cap
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect x="158" y="48" width="84" height="44" rx="10" fill="#2A2A2A"/><rect x="166" y="54" width="68" height="8" rx="4" fill="#444444"/><rect x="164" y="88" width="72" height="10" rx="2" fill="#9A7B45"/></svg>`,
    // 1: Silicone Ring
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect x="160" y="99" width="80" height="11" rx="5" fill="#C9BFA9" stroke="#9A7B45" stroke-width="1.5"/></svg>`,
    // 2: Wide-Mouth Collar
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><path d="M162 112 L238 112 L254 156 L146 156 Z" fill="#D8D2C5" stroke="#1A1A1A" stroke-width="1.5"/></svg>`,
    // 3: Powder-Coated Outer Shell
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect x="138" y="156" width="124" height="248" rx="14" fill="#EFE7D6" stroke="#1A1A1A" stroke-width="1.5"/><text x="200" y="286" font-family="sans-serif" font-size="14" letter-spacing="5" text-anchor="middle" fill="#1A1A1A">CAMEL</text></svg>`,
    // 4: Copper-Lined Vacuum Core
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect x="150" y="168" width="100" height="224" rx="10" fill="none" stroke="#9A7B45" stroke-width="2" stroke-dasharray="5 4"/></svg>`,
    // 5: Silent Silicone Base
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect x="142" y="406" width="116" height="20" rx="8" fill="#1A1A1A"/></svg>`
  ];
  return {
    preview_url: svgDataUrl(layers[index] || layers[3]),
    aspect_ratio: 0.8,
    alt: `Flask layer ${index + 1}`
  };
}

function makePreviewBottleImage(fillColor, labelColor = '#1A1A1A') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
    <rect x="158" y="54" width="84" height="42" rx="9" fill="#2A2A2A"/>
    <rect x="164" y="96" width="72" height="10" rx="2" fill="#9A7B45"/>
    <path d="M162 106 L238 106 L254 152 L146 152 Z" fill="#D8D2C5" stroke="#1A1A1A" stroke-width="1.5"/>
    <rect x="138" y="152" width="124" height="252" rx="14" fill="${fillColor}" stroke="#1A1A1A" stroke-width="1.5"/>
    <text x="200" y="284" font-family="sans-serif" font-size="14" letter-spacing="5" text-anchor="middle" fill="${labelColor}">CAMEL</text>
    <rect x="142" y="404" width="116" height="18" rx="7" fill="#1A1A1A"/>
  </svg>`;
  return { preview_url: svgDataUrl(svg), aspect_ratio: 0.8, alt: 'Camel Flask' };
}

function createEngine() {
  const locales = readJson('locales/en.default.json');

  const engine = new Liquid({
    root: [path.join(ROOT, 'snippets'), path.join(ROOT, 'sections'), path.join(ROOT, 'layout')],
    partials: [path.join(ROOT, 'snippets')],
    extname: '.liquid',
    strictVariables: false,
    strictFilters: false
  });

  engine.registerFilter('asset_url', (name) => `/assets/${name}`);
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);
  engine.registerFilter('image_url', (img) => {
    if (!img) return '';
    if (typeof img === 'string') return img;
    return img.preview_url || '';
  });
  engine.registerFilter('font_face', () => '');
  engine.registerFilter('url_encode', (val) => encodeURIComponent(String(val ?? '')));
  engine.registerFilter('t', (key) => {
    const parts = String(key).split('.');
    let cur = locales;
    for (const p of parts) {
      if (cur && typeof cur === 'object' && p in cur) cur = cur[p];
      else return key;
    }
    return typeof cur === 'string' ? cur : key;
  });

  engine.registerTag('schema', {
    parse(tagToken, remainTokens) {
      this.tpls = [];
      const stream = this.liquid.parser.parseStream(remainTokens);
      stream.on('tag:endschema', () => stream.stop());
      stream.start();
    },
    render() {
      return '';
    }
  });

  engine.registerTag('style', {
    parse(tagToken, remainTokens) {
      this.tpls = [];
      const stream = this.liquid.parser.parseStream(remainTokens);
      stream
        .on('template', (tpl) => this.tpls.push(tpl))
        .on('tag:endstyle', () => stream.stop())
        .on('end', () => { throw new Error('Unclosed {% style %}'); });
      stream.start();
    },
    *render(ctx) {
      const inner = yield this.liquid.renderer.renderTemplates(this.tpls, ctx);
      return `<style>${inner}</style>`;
    }
  });

  engine.registerTag('form', {
    parse(tagToken, remainTokens) {
      this.tpls = [];
      const stream = this.liquid.parser.parseStream(remainTokens);
      stream
        .on('template', (tpl) => this.tpls.push(tpl))
        .on('tag:endform', () => stream.stop())
        .on('end', () => { throw new Error('Unclosed {% form %}'); });
      stream.start();
    },
    *render(ctx) {
      const inner = yield this.liquid.renderer.renderTemplates(this.tpls, ctx);
      return `<form method="post" action="#newsletter" onsubmit="event.preventDefault();">${inner}</form>`;
    }
  });

  engine.registerTag('sections', {
    parse(tagToken) {
      this.groupName = tagToken.args.replace(/['"]/g, '').trim();
    },
    *render(ctx) {
      const group = readJson(path.join('sections', `${this.groupName}.json`));
      let html = '';
      for (const secId of group.order || []) {
        const secDef = group.sections[secId];
        html += yield renderSection(engine, secId, secDef, ctx.getAll());
      }
      return html;
    }
  });

  return engine;
}

function hydrateSectionPreview(secDef) {
  const settings = { ...(secDef.settings || {}) };
  const blocks = (secDef.block_order || []).map((id) => {
    const blk = secDef.blocks[id];
    return {
      id,
      type: blk.type,
      shopify_attributes: '',
      settings: { ...(blk.settings || {}) }
    };
  });

  return { settings, blocks };
}

async function renderSection(engine, secId, secDef, baseContext) {
  const { settings, blocks } = hydrateSectionPreview(secDef);
  const templatePath = path.join(ROOT, 'sections', `${secDef.type}.liquid`);
  const src = fs.readFileSync(templatePath, 'utf8');
  return engine.parseAndRender(src, {
    ...baseContext,
    section: { id: secId, settings, blocks }
  });
}

async function renderHomePage() {
  const engine = createEngine();
  const settingsData = readJson('config/settings_data.json').current;
  const indexJson = readJson('templates/index.json');

  const baseContext = {
    settings: {
      ...settingsData,
      type_header_font: { family: 'Manrope', fallback_families: 'sans-serif' },
      type_body_font: { family: 'Inter', fallback_families: 'sans-serif' }
    },
    request: { locale: { iso_code: 'en' } },
    shop: { name: 'Camel', policies: [] },
    cart: { item_count: 0 },
    routes: {
      root_url: '/',
      cart_url: '/cart',
      all_products_collection_url: '/collections/all'
    },
    page_title: 'Camel — Stainless Steel Flasks',
    page_description: 'Phase 1 local preview',
    canonical_url: `http://localhost:${PORT}/`,
    content_for_header: ''
  };

  let mainHtml = '';
  for (const secId of indexJson.order || []) {
    mainHtml += await renderSection(engine, secId, indexJson.sections[secId], baseContext);
  }

  const layoutSrc = fs.readFileSync(path.join(ROOT, 'layout', 'theme.liquid'), 'utf8');
  return engine.parseAndRender(layoutSrc, {
    ...baseContext,
    content_for_layout: mainHtml
  });
}

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.json': 'application/json; charset=utf-8'
};

if (process.argv.includes('--check')) {
  const html = await renderHomePage();
  console.log(`Preview render OK (${html.length} bytes).`);
  process.exit(0);
}

const server = http.createServer(async (req, res) => {
  try {
    const reqPath = (req.url || '/').split('?')[0];
    if (reqPath.startsWith('/assets/')) {
      const assetPath = path.join(ROOT, reqPath);
      if (fs.existsSync(assetPath)) {
        const ext = path.extname(assetPath);
        const contentType = MIME[ext] || 'application/octet-stream';
        const stat = fs.statSync(assetPath);
        const range = req.headers.range;

        if (range) {
          const parts = range.replace(/bytes=/, '').split('-');
          const start = parseInt(parts[0], 10);
          const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${stat.size}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': end - start + 1,
            'Content-Type': contentType
          });
          fs.createReadStream(assetPath, { start, end }).pipe(res);
          return;
        }

        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': stat.size,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-store'
        });
        fs.createReadStream(assetPath).pipe(res);
        return;
      }
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const html = await renderHomePage();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  } catch (err) {
    console.error(err);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(err.stack || err.message);
  }
});

server.listen(PORT, () => {
  console.log(`Camel Phase 1 preview running at http://localhost:${PORT}`);
});
