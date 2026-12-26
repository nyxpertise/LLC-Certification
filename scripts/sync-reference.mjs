import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const origin = 'https://llc-certification.org/';
const pages = [
  { url: origin, output: 'index.html', css: 'styles/home.css' },
  { url: origin + 'verifiez-la-validite-de-votre-certificat/', output: 'verifiez-la-validite-de-votre-certificat/index.html', css: 'styles/certificate.css' },
];
const manifest = {};
const pending = new Map();
const decode = s => s.replace(/&#0?38;|&amp;/g, '&');
const relative = (from, to) => path.relative(path.dirname(from), to).replaceAll('\\', '/') || './';
const headers = { 'User-Agent': 'Mozilla/5.0' };

async function get(url) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error(`${response.status}: ${url}`);
  return response;
}

async function localizeCss(css, url, output) {
  const matches = [...css.matchAll(/url\(\s*(['"]?)([^)'"\s]+)\1\s*\)/g)];
  const replacements = await Promise.all(matches.map(async match => {
    const value = decode(match[2]);
    if (/^(data:|#)/.test(value)) return [match[0], match[0]];
    const absolute = new URL(value, url);
    const hash = absolute.hash;
    absolute.hash = '';
    const local = await download(absolute.href);
    return [match[0], `url("${relative(output, local)}${hash}")`];
  }));
  for (const [before, after] of replacements) css = css.replaceAll(before, after);
  return css;
}

function download(url) {
  url = decode(url);
  if (pending.has(url)) return pending.get(url);
  const work = (async () => {
    const response = await get(url);
    const type = response.headers.get('content-type') || '';
    const u = new URL(url);
    let name = decodeURIComponent(path.posix.basename(u.pathname)).replace(/[^a-zA-Z0-9._-]/g, '-');
    if (type.includes('text/css') && !name.endsWith('.css')) name = 'fonts.css';
    const group = type.includes('css') ? 'css' : /font|woff|ttf/.test(type + name) ? 'fonts' : /javascript/.test(type) || name.endsWith('.js') ? 'js' : 'images';
    const local = `assets/${group}/${createHash('sha256').update(url).digest('hex').slice(0, 8)}-${name}`;
    manifest[url] = local;
    await fs.mkdir(path.dirname(local), { recursive: true });
    if (type.includes('css')) {
      let css = await response.text();
      css = css.replace(/\/\*# sourceMappingURL=.*?\*\//g, '');
      await fs.writeFile(local, await localizeCss(css, url, local));
    } else {
      await fs.writeFile(local, Buffer.from(await response.arrayBuffer()));
    }
    return local;
  })();
  pending.set(url, work);
  return work;
}

// The public contact widget is rendered server-side by the source site.
// Capture its public appearance without copying tracking or remote form logic.
const form = new FormData();
form.append('siteleads_load_widgets', '1');
form.append('payload', JSON.stringify({ widgets: ['widget-1784054839783'], referrer: { source: 'browser', referrer: '' }, device: 'desktop' }));
const widgetResponse = await fetch(origin, { method: 'POST', body: form });
if (!widgetResponse.ok) throw new Error('Unable to read contact widget');
const widgetData = (await widgetResponse.json()).data;
const greetingIcon = await download('https://s.w.org/images/core/emoji/17.0.2/svg/1f44b.svg');
const widget = Object.values(widgetData.widgets).map(w => w.content).join('\n');

for (const page of pages) {
  let html = await (await get(page.url)).text();
  // Keep the theme's layout interactions, with no WordPress runtime dependency.
  html = html.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, (tag, attrs) => {
    if (/src=/.test(attrs)) return /jquery|imagesloaded|masonry|colibri-page-builder/.test(attrs) ? tag : '';
    return /id=["']colibri-js-extra["']/.test(attrs) ? tag : '';
  });
  html = html.replace(/<link\b[^>]*>/gi, tag => /rel=["']stylesheet["']/.test(tag) ? tag : '');
  html = html.replace(/<meta\b[^>]*(?:name=["'](?:generator|robots)["'])[^>]*>/gi, '');

  const styles = [];
  html = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_, css) => { styles.push(css); return ''; });
  await fs.mkdir(path.dirname(page.css), { recursive: true });
  await fs.writeFile(page.css, await localizeCss(styles.join('\n\n'), page.url, page.css));
  html = html.replace('</head>', `<link rel="stylesheet" href="${relative(page.output, page.css)}">\n<link rel="stylesheet" href="${relative(page.output, 'styles/local.css')}">\n</head>`);

  const assetTags = [...html.matchAll(/<(?:link|script|img)\b[^>]*\b(?:href|src)=["'](https?:\/\/[^"']+)["'][^>]*>/gi)];
  for (const match of assetTags) {
    const local = await download(match[1]);
    html = html.replaceAll(match[1], relative(page.output, local));
  }

  for (const destination of pages) {
    html = html.replaceAll(`href="${destination.url}"`, `href="${relative(page.output, destination.output)}"`);
  }
  // A static replica cannot send email or query the private certificate database.
  // Preserve the controls and make this limitation explicit only after use.
  html = html.replace(/<form\b([^>]*)>/gi, (_, attrs) => `<form${attrs.replace(/\saction=["'][^"']*["']/gi, '').replace(/\snovalidate(?:=["'][^"']*["'])?/gi, '')} action="#" data-local-form>`);
  html = html.replace(/aria-required="true"/g, 'aria-required="true" required');
  html = html.replace(/(<input\b[^>]*name="s")/g, '$1 required aria-label="Verification code"');
  html = html.replace(/<fieldset class="hidden-fields-container">[\s\S]*?<\/fieldset>/g, '');
  html = html.replace(/(<input\b[^>]*class="[^"]*wpcf7-submit[^>]*>)/g, '$1<span class="wpcf7-spinner" aria-hidden="true"></span>');
  html = html.replace(/<!--[^]*?-->/g, '');
  const pageWidget = widget.replace('👋', `<img class="emoji" alt="👋" src="${relative(page.output, greetingIcon)}">`);
  html = html.replace(/<div style="display:none!important" data-siteleads-widget-placeholders="[^"]*"><\/div>/, pageWidget);
  for (const style of widgetData.styles || []) {
    if (style.type === 'url') {
      const local = await download(style.value);
      html = html.replace('</head>', `<link rel="stylesheet" href="${relative(page.output, local)}">\n</head>`);
    }
  }
  html = html.replace('</body>', `<script src="${relative(page.output, 'scripts/main.js')}" defer></script>\n</body>`);
  await fs.mkdir(path.dirname(page.output), { recursive: true });
  await fs.writeFile(page.output, html.replace(/\n\s*\n\s*\n/g, '\n\n'));
  console.log(`Created ${page.output}`);
}
await fs.writeFile('assets/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`Saved ${Object.keys(manifest).length} local assets.`);
