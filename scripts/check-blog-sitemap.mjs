// Run after a deploy with node scripts/check-blog-sitemap.mjs [origin].
// A valid sitemap can still contain fallback posts and omit the CMS articles.
const origin = new URL(process.argv[2] ?? "https://bellostas.studio").origin;
const issues = [];

async function read(path) {
  const res = await fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(20000) });
  if (res.status !== 200) {
    issues.push(`${path} → HTTP ${res.status}`);
    return "";
  }
  return res.text();
}

const [xml, html] = await Promise.all([read("/sitemap.xml"), read("/blog")]);
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
const posts = new Set(urls.filter(path => /^\/(en\/)?blog\/[^/]+$/.test(path)));
const visible = new Set([...html.matchAll(/<a\b[^>]*\bhref="(\/blog\/[^"?#/]+)"/g)].map(([, path]) => path));
if (!visible.size) issues.push("El listado del blog no contiene artículos enlazados.");
for (const path of visible) {
  if (!posts.has(path)) issues.push(`Falta en el sitemap: ${path}`);
}
for (const path of posts) {
  const post = await read(path);
  if (!post) continue;
  const canonical = post.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
  if (!canonical || new URL(canonical, origin).pathname !== path) issues.push(`Canónica incorrecta: ${path}`);
  if (/<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(post)) issues.push(`No indexable: ${path}`);
}
console.log(origin, { enlazados: visible.size, enSitemap: posts.size });
if (issues.length) {
  console.error(issues.join("\n"));
  process.exitCode = 1;
}
