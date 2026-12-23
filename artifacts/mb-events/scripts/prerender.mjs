// Writes a finished HTML file for every page, plus 404.html, sitemap.xml, and the sitemap line in robots.txt,
// so search engines and link previews see real content without running JavaScript.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'dist/public');
const server = path.join(root, 'dist/server');
const { SITE_URL, headHtml, notFoundPage, pages, render } = await import(pathToFileURL(path.join(server, 'entry-server.js')).href);

const template = await fs.readFile(path.join(out, 'index.html'), 'utf8');
const HEAD = /<!--page-head-->[\s\S]*?<!--\/page-head-->/;
const ROOT = '<div id="root"></div>';
if (!HEAD.test(template) || !template.includes(ROOT)) throw new Error('index.html is missing its page-head markers or empty root.');

const build = (page) =>
  template.replace(HEAD, () => headHtml(page)).replace(ROOT, () => `<div id="root">${render(page.path)}</div>`);

for (const page of pages) {
  const file = page.path === '/' ? path.join(out, 'index.html') : path.join(out, page.path, 'index.html');
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, build(page));
}
await fs.writeFile(path.join(out, '404.html'), build(notFoundPage));
await fs.writeFile(
  path.join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((page) => `  <url><loc>${SITE_URL}${page.path}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
);
await fs.appendFile(path.join(out, 'robots.txt'), `\nSitemap: ${SITE_URL}/sitemap.xml\n`);
await fs.rm(server, { recursive: true, force: true });
console.log(`Pre-built ${pages.length} pages, 404.html, and sitemap.xml.`);
