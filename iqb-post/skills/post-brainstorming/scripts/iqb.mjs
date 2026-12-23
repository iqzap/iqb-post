#!/usr/bin/env node
// IQB Post: buat, baca, ubah, dan export HTML post Instagram. Tanpa dependensi, butuh Node 18+.
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const SKILL = path.resolve(path.dirname(SELF), '..');
const ASSETS = path.join(SKILL, 'assets');
const STATUSES = ['ide', 'draf', 'siap', 'tayang'];
const FONTS = ['montserrat', 'poppins', 'inter', 'jakarta', 'anton', 'bebas'];
const HEADLINE_ONLY = ['anton', 'bebas'];
const GUIDE = { summary: '', audience: '', products: [], voice: [], say: [], avoid: [], captions: [], claimsAllowed: [], claimsForbidden: [], cta: [], hashtags: [], sources: [] };
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const MAX_IMAGE = 30 * 1024 * 1024;

/** Kesalahan yang bisa diperbaiki pemanggil. Pesannya langsung ditampilkan. */
class Problem extends Error {}
const stop = (message) => {
  throw new Problem(message);
};

/* ---------- HTML <-> data ---------- */

const tag = (id) => `<script type="application/json" id="${id}">`;
const embed = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');

function block(html, id, file) {
  const open = html.indexOf(tag(id));
  if (open < 0) stop(`${file} is not an IQB Post file.`);
  const start = open + tag(id).length;
  return JSON.parse(html.slice(start, html.indexOf('</script>', start)));
}

async function load(file) {
  const html = await readFile(file, 'utf8').catch(() => stop(`File not found: ${file}`));
  return { data: block(html, 'iqb-data', file), files: block(html, 'iqb-files', file) };
}

const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const titleOf = (data) => (data.kind === 'post' ? data.post.title : data.kind === 'brand' ? `Brand ${data.brand.name}` : 'Kalender konten');

let shell;
/** Halaman selalu disusun dari shell milik skill ini, jadi file lama ikut mendapat perbaikan editor. */
async function compose(data, files, token) {
  shell ??= await readFile(path.join(ASSETS, 'shell.html'), 'utf8');
  const meta = token ? `<meta name="iqb-token" content="${token}">` : '';
  // Fungsi, bukan teks pengganti, karena tanda $ di data punya arti khusus.
  return shell
    .replace(/<html lang="\w+">/, () => `<html lang="${data.lang}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(titleOf(data))}</title>${meta}`)
    .replace(`${tag('iqb-data')}null`, () => `${tag('iqb-data')}${embed(data)}`)
    .replace(`${tag('iqb-files')}{}`, () => `${tag('iqb-files')}${embed(files)}`);
}

async function writeAtomic(file, content) {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${randomBytes(4).toString('hex')}.tmp`;
  await writeFile(temp, content);
  for (let attempt = 0; ; attempt++) {
    try {
      return await rename(temp, file);
    } catch (e) {
      // Windows menolak sebentar kalau antivirus sedang membaca file itu.
      if (attempt >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) {
        await rm(temp, { force: true });
        throw e;
      }
      await new Promise((done) => setTimeout(done, 60 * 2 ** attempt));
    }
  }
}

/** Simpan, naikkan nomor versi, dan buang foto yang tidak dipakai lagi. */
async function store(file, data, files) {
  data.rev = (data.rev ?? 0) + 1;
  const used = new Set((data.brand?.assets ?? []).map((a) => `brand:${a.src}`));
  for (const slide of data.post?.slides ?? []) {
    for (const photo of [...slide.photos, slide.inset]) if (photo) [photo.src, photo.cutout].forEach((src) => src && used.add(src));
  }
  const kept = Object.fromEntries(Object.entries(files).filter(([key]) => used.has(key)));
  if (data.raw) data.raw = data.raw.filter((key) => used.has(key));
  await writeAtomic(file, await compose(data, kept));
}

/* ---------- foto ---------- */

async function embedImage(file, data, files, prefix = '') {
  let source = file;
  let ext = path.extname(file).toLowerCase();
  if (['.heic', '.heif'].includes(ext)) {
    if (process.platform !== 'darwin') stop(`${file}: HEIC can't be read here. Convert it to JPG first.`);
    source = path.join(await mkdtemp(path.join(os.tmpdir(), 'iqb-')), 'foto.jpg');
    await run('sips', ['-s', 'format', 'jpeg', file, '--out', source]);
    ext = '.jpg';
  }
  if (!MIME[ext]) stop(`${file}: use JPG, PNG, WebP, SVG or HEIC.`);
  const body = await readFile(source).catch(() => stop(`Photo not found: ${file}`));
  if (body.length > MAX_IMAGE) stop(`${file} is larger than 30 MB. Make it smaller first.`);
  const name = slug(path.basename(file, path.extname(file))).slice(0, 40) || 'foto';
  const src = `${name}-${createHash('sha1').update(body).digest('hex').slice(0, 6)}${ext === '.jpeg' ? '.jpg' : ext}`;
  const key = prefix + src;
  if (!files[key]) {
    files[key] = `data:${MIME[ext]};base64,${body.toString('base64')}`;
    data.raw = [...new Set([...(data.raw ?? []), key])];
  }
  return src;
}

const slug = (text) =>
  text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

const today = () => new Date().toLocaleDateString('sv');

/* ---------- brand ---------- */

/** Folder proyek dulu, lalu skill brand (iqb-brand-*) yang terpasang di sebelah skill ini. */
async function findBrands(project) {
  const places = [path.join(project, 'brand')];
  const found = [];
  for (const place of places) {
    for (const name of await readdir(place).catch(() => [])) found.push(path.join(place, name, 'guideline.html'));
  }
  for (const name of await readdir(path.dirname(SKILL)).catch(() => [])) {
    if (name.startsWith('iqb-brand-')) found.push(path.join(path.dirname(SKILL), name, 'guideline.html'));
  }
  return found.filter((file) => existsSync(file));
}

async function loadBrand(project, wanted) {
  if (wanted?.endsWith('.html')) return load(path.resolve(wanted));
  const all = await Promise.all((await findBrands(project)).map(load));
  if (!all.length) stop('No brand guideline found. Run the init skill first, or pass "brand": "path/to/guideline.html".');
  if (!wanted && all.length > 1) stop(`Several brands found. Set "brand" to one of: ${all.map((b) => b.data.brand.id).join(', ')}`);
  return (wanted ? all.find((b) => b.data.brand.id === wanted) : all[0]) ?? stop(`Brand "${wanted}" not found. Available: ${all.map((b) => b.data.brand.id).join(', ')}`);
}

async function commandBrand(project, jsonFile) {
  const input = await readJson(jsonFile);
  const base = path.dirname(path.resolve(jsonFile));
  if (!input.name?.trim()) stop('"name" is required.');
  const id = input.id ?? (slug(input.name) || 'brand');
  if (id !== slug(id)) stop('"id" may only contain a-z, 0-9 and "-".');
  const file = path.join(project, 'brand', id, 'guideline.html');
  const old = existsSync(file) ? await load(file) : null;
  if (old && input.rev !== undefined && input.rev !== old.data.rev) stop('The guideline changed after you read it. Run "read" again and reapply your change.');

  const files = { ...old?.files };
  const data = { v: 1, kind: 'brand', lang: input.lang ?? old?.data.lang ?? 'id', rev: old?.data.rev ?? 0, brand: null, guide: null, raw: old?.data.raw, templates: old?.data.templates };
  if (!['id', 'en'].includes(data.lang)) stop('"lang" must be "id" or "en".');
  const before = old?.data.brand;

  const asset = async (entry) => {
    const src = typeof entry === 'string' ? entry : entry.src;
    const known = before?.assets.find((a) => a.src === src);
    if (known) return known;
    return { src: await embedImage(path.resolve(base, src), data, files, 'brand:'), transparent: false };
  };
  let assets = before?.assets ?? [];
  if (input.assets) assets = await Promise.all(input.assets.map(asset));
  let logo = before?.logo ?? null;
  if (input.logo !== undefined) {
    logo = null;
    if (input.logo) {
      const entry = await asset(input.logo);
      logo = entry.src;
      if (!assets.some((a) => a.src === logo)) assets = [entry, ...assets];
    }
  }

  const colors = { primary: '#1d2b53', accent: '#8fd3ff', highlight: '#ffd23f', ...before?.colors, ...input.colors };
  for (const [name, value] of Object.entries(colors)) if (!/^#[0-9a-f]{6}$/i.test(value)) stop(`colors.${name} must look like #1d2b53, got "${value}".`);
  const fonts = { headline: 'montserrat', body: 'montserrat', ...before?.fonts, ...input.fonts };
  for (const [name, value] of Object.entries(fonts)) {
    if (!FONTS.includes(value)) stop(`fonts.${name}: "${value}" is not available. Use: ${FONTS.join(', ')}.`);
  }
  if (HEADLINE_ONLY.includes(fonts.body)) stop(`fonts.body can't be ${fonts.body}, it only works for headlines.`);

  data.brand = {
    id,
    name: input.name.trim(),
    handle: input.handle ?? before?.handle ?? '@namaakun',
    logo,
    colors: Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, v.toLowerCase()])),
    fonts,
    uppercase: input.uppercase ?? before?.uppercase ?? false,
    highlightStyle: input.highlightStyle ?? before?.highlightStyle ?? 'warna',
    assets,
  };
  if (!['warna', 'blok'].includes(data.brand.highlightStyle)) stop('"highlightStyle" must be "warna" or "blok".');
  const guide = { ...GUIDE, ...old?.data.guide, ...input.guide };
  for (const key of Object.keys(guide)) {
    if (!(key in GUIDE)) stop(`guide.${key} is not a known field. Use: ${Object.keys(GUIDE).join(', ')}.`);
    if (typeof guide[key] !== typeof GUIDE[key] || Array.isArray(guide[key]) !== Array.isArray(GUIDE[key])) stop(`guide.${key} must be ${Array.isArray(GUIDE[key]) ? 'a list of texts' : 'text'}.`);
  }
  data.guide = guide;
  await store(file, data, files);
  console.log(`${old ? 'Updated' : 'Created'} ${path.relative(process.cwd(), file)}`);
}

/* ---------- post ---------- */

const builtIn = async () => JSON.parse(await readFile(path.join(ASSETS, 'templates.json'), 'utf8'));

function checkSlide(slide, at, templates) {
  const template = templates.find((t) => t.id === slide.template);
  if (!template) stop(`${at}: template "${slide.template}" does not exist. Available: ${templates.map((t) => t.id).join(', ')}`);
  const keys = template.fields.map((f) => f.key);
  for (const [key, value] of Object.entries(slide.text ?? {})) {
    if (!keys.includes(key)) stop(`${at} (${template.id}): no text field "${key}". Fields: ${keys.join(', ')}`);
    if (typeof value !== 'string') stop(`${at}: text.${key} must be text.`);
    if ((value.match(/\*/g)?.length ?? 0) % 2) stop(`${at}: text.${key} has an unpaired * (use *word* to highlight).`);
  }
  for (const [key, value] of Object.entries(slide.options ?? {})) {
    const option = template.options.find((o) => o.key === key);
    if (!option) stop(`${at} (${template.id}): no option "${key}". Options: ${template.options.map((o) => o.key).join(', ')}`);
    const values = option.choices.map((c) => c.value);
    if (!values.includes(value)) stop(`${at}: options.${key} must be one of: ${values.join(', ')}`);
  }
  if ((slide.photos?.length ?? 0) > template.photos.max) stop(`${at} (${template.id}): at most ${template.photos.max} photos.`);
  if (slide.inset && !template.inset) stop(`${at} (${template.id}): this template has no round inset photo.`);
}

async function commandPost(project, jsonFile) {
  const input = await readJson(jsonFile);
  const base = path.dirname(path.resolve(jsonFile));
  const source = input.post ?? input;
  if (!source.title?.trim()) stop('"title" is required.');
  if (!Array.isArray(source.slides) || !source.slides.length || source.slides.length > 10) stop('"slides" must hold 1 to 10 slides.');
  const id = source.id ?? `${source.date ?? today()}-${slug(source.title) || 'post'}`;
  if (id !== slug(id)) stop('"id" may only contain a-z, 0-9 and "-", at most 60 characters.');
  const file = path.join(project, 'posts', id, 'post.html');
  const old = existsSync(file) ? await load(file) : null;
  if (old && source.id === undefined) stop(`posts/${id} already exists. Set "id" to update it, or change the title.`);
  if (old && input.rev !== old.data.rev) stop(`posts/${id} changed after you read it (or "rev" is missing). Run "read" again and reapply your change, so the user's edits are not lost.`);

  // Post lama memakai brand yang tertanam, kecuali diminta memuat ulang dari guideline.
  const fresh = !old || input.refreshBrand || (typeof input.brand === 'string' && input.brand !== old.data.brand.id);
  const brand = fresh ? await loadBrand(project, typeof input.brand === 'string' ? input.brand : old?.data.brand.id) : null;
  const files = { ...old?.files };
  const data = { v: 1, kind: 'post', lang: input.lang ?? brand?.data.lang ?? old.data.lang, rev: old?.data.rev ?? 0, post: null, brand: old?.data.brand, templates: old?.data.templates, raw: old?.data.raw };
  if (brand) {
    for (const key of Object.keys(files)) if (key.startsWith('brand:')) delete files[key];
    Object.assign(files, brand.files);
    data.brand = brand.data.brand;
    data.raw = [...(data.raw ?? []).filter((key) => !key.startsWith('brand:')), ...(brand.data.raw ?? [])];
    data.templates = brand.data.templates;
  }

  const custom = data.templates ?? [];
  const templates = [...(await builtIn()).filter((t) => !custom.some((c) => c.id === t.id)), ...custom];
  const known = (src) => (files[src] ? src : null);
  const photo = async (entry, at) => {
    if (!entry) return null;
    const given = typeof entry === 'string' ? { src: entry } : entry;
    const place = async (src) => {
      if (src.startsWith('brand:') && !files[src]) stop(`${at}: "${src}" is not a brand asset. Available: ${data.brand.assets.map((a) => `brand:${a.src}`).join(', ') || 'none'}`);
      return known(src) ?? embedImage(path.resolve(base, src), data, files);
    };
    const src = await place(given.src);
    const asset = data.brand.assets.find((a) => `brand:${a.src}` === src);
    const result = { transparent: asset?.transparent ?? false, x: 50, y: 50, zoom: 1, ...given, src };
    if (given.cutout) result.cutout = await place(given.cutout);
    return result;
  };
  const slides = [];
  for (const [i, slide] of source.slides.entries()) {
    const at = `Slide ${i + 1}`;
    checkSlide(slide, at, templates);
    slides.push({
      id: slide.id ?? randomBytes(4).toString('hex'),
      template: slide.template,
      text: slide.text ?? {},
      photos: await Promise.all((slide.photos ?? []).map((p) => photo(p, at))),
      inset: await photo(slide.inset, at),
      options: slide.options ?? {},
    });
  }
  const used = new Set(slides.map((s) => s.template));
  if (!custom.some((t) => used.has(t.id))) delete data.templates;

  const now = new Date().toISOString();
  const plan = checkPlan({ status: source.status ?? old?.data.post.status ?? 'draf', date: source.date ?? old?.data.post.date ?? null });
  data.post = {
    id,
    title: source.title.trim(),
    brandId: data.brand.id,
    createdAt: old?.data.post.createdAt ?? now,
    updatedAt: now,
    ...plan,
    caption: source.caption ?? old?.data.post.caption ?? '',
    scheduled: source.scheduled ?? old?.data.post.scheduled ?? null,
    slides,
  };
  if (data.post.caption.length > 2200) stop(`The caption has ${data.post.caption.length} characters. Instagram allows 2,200.`);
  await store(file, data, files);
  console.log(`${old ? 'Updated' : 'Created'} ${path.relative(process.cwd(), file)}`);
}

function checkPlan({ status, date }) {
  if (status !== undefined && !STATUSES.includes(status)) stop(`status must be one of: ${STATUSES.join(', ')}`);
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) stop('date must look like 2026-12-31.');
  return { ...(status !== undefined && { status }), ...(date !== undefined && { date: date || null }) };
}

async function setPlan(file, change) {
  const { data, files } = await load(file);
  if (data.kind !== 'post') stop(`${file} is not a post.`);
  Object.assign(data.post, change);
  await store(file, data, files);
  return data.post;
}

async function commandPlan(file, args) {
  const change = checkPlan({ status: args.status, date: args.date === 'none' ? '' : args.date });
  if (args.tebar === 'none') change.scheduled = null;
  else if (args.tebar) {
    if (!args.at || Number.isNaN(Date.parse(args.at)) || !/(Z|[+-]\d\d:\d\d)$/.test(args.at)) stop('--at must be a full time with offset, like 2026-12-31T19:00:00+07:00');
    change.scheduled = { id: args.tebar, at: args.at, accounts: (args.accounts ?? '').split(',').filter(Boolean) };
    change.date ??= args.at.slice(0, 10);
  }
  if (!Object.keys(change).length) stop('Nothing to change. Use --status, --date, or --tebar ID --at TIME --accounts a,b');
  const post = await setPlan(path.resolve(file), change);
  console.log(JSON.stringify({ id: post.id, status: post.status, date: post.date, scheduled: post.scheduled }));
}

async function commandRead(file, args) {
  const { data, files } = await load(path.resolve(file));
  const { v: _, raw: __, templates, ...rest } = data;
  const out = {
    ...rest,
    ...(templates && { templates: templates.map((t) => t.id) }),
    files: Object.entries(files).map(([key, url]) => `${key} (${Math.round((url.length * 0.75) / 1024)} KB)`),
  };
  const text = JSON.stringify(out, null, 2);
  if (!args.out) return console.log(text);
  await writeFile(args.out, text);
  console.log(`Wrote ${args.out}`);
}

/** Keluarkan foto yang tertanam, misalnya untuk dilihat AI atau dihapus background-nya. */
async function commandPhoto(file, key, out) {
  const { files } = await load(path.resolve(file));
  const url = files[key] ?? stop(`No photo "${key}". Available: ${Object.keys(files).join(', ')}`);
  await writeAtomic(path.resolve(out), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  console.log(`Wrote ${out}`);
}

async function commandList(project) {
  const posts = (await listPosts(project)).map(({ data }) => {
    const { id, title, status, date, scheduled, slides } = data.post;
    return { id, title, brand: data.brand.id, status, date, scheduled, slides: slides.length };
  });
  const brands = [];
  for (const file of await findBrands(project)) brands.push({ id: (await load(file)).data.brand.id, file });
  console.log(JSON.stringify({ brands, posts }, null, 2));
}

async function listPosts(project) {
  const dir = path.join(project, 'posts');
  const list = [];
  for (const name of (await readdir(dir).catch(() => [])).sort()) {
    const file = path.join(dir, name, 'post.html');
    if (!existsSync(file)) continue;
    try {
      const entry = await load(file);
      // Folder yang disalin atau diganti namanya tetap dikenali dari foldernya.
      entry.data.post.id = name;
      list.push(entry);
    } catch (e) {
      console.error(`Skipped ${file}: ${e.message}`);
    }
  }
  return list;
}

/* ---------- template buatan sendiri ---------- */

async function commandTemplate(project, brandId, dir) {
  const id = path.basename(path.resolve(dir));
  if (id !== slug(id)) stop('The template folder name may only contain a-z, 0-9 and "-".');
  const [json, html, css] = await Promise.all(
    ['template.json', 'template.html', 'style.css'].map((f) => readFile(path.join(dir, f), 'utf8').catch(() => stop(`Missing ${f} in ${dir}`))),
  );
  let meta;
  try {
    meta = JSON.parse(json);
  } catch (e) {
    stop(`template.json is not valid JSON: ${e.message}`);
  }
  const problems = [];
  const expect = (ok, message) => ok || problems.push(message);
  expect(meta.name && meta.hint, 'template.json needs "name" and "hint".');
  expect(['cover', 'isi'].includes(meta.group), '"group" must be "cover" or "isi".');
  expect(Array.isArray(meta.fields) && meta.fields.every((f) => f.key && f.label && f.placeholder), '"fields" needs key, label and placeholder for each field.');
  expect(meta.fields?.some?.((f) => f.key === 'headline'), 'One field must have the key "headline".');
  expect(Number.isInteger(meta.photos?.max) && typeof meta.photos?.cutout === 'boolean', '"photos" must look like { "max": 1, "cutout": false }.');
  expect(typeof meta.inset === 'boolean', '"inset" must be true or false.');
  expect(Array.isArray(meta.options) && meta.options.every((o) => o.key && o.label && o.choices?.length > 1), '"options" is a list, each with key, label and at least 2 choices (may be empty).');
  expect(!/<(script|iframe|link|object|embed|style)\b|\son\w+\s*=|javascript:/i.test(html), 'template.html may not contain scripts, frames, links, styles or event handlers.');
  expect(!/@import|url\((?!\s*['"]?data:)|https?:/i.test(css), 'style.css may not load anything from outside (@import, url, http).');
  expect(!/(src|href)\s*=/i.test(html), 'template.html may not use src or href. Photos come from data-photos / data-photo.');
  const texts = [...html.matchAll(/data-text="([\w-]+)"/g)].map((m) => m[1]);
  for (const f of meta.fields ?? []) expect(texts.includes(f.key), `Field "${f.key}" has no data-text="${f.key}" in template.html.`);
  for (const key of texts) expect(meta.fields?.some?.((f) => f.key === key), `data-text="${key}" has no field in template.json.`);
  if (meta.photos?.max > 0) expect(/data-photos?\b/.test(html), 'Photos are allowed but template.html has no data-photos or data-photo="0".');
  for (const m of html.matchAll(/data-fit="([^"]*)"/g)) expect(/^\d+,\d+$/.test(m[1]), `data-fit="${m[1]}" must be "min,max".`);
  for (const [, key] of html.matchAll(/\{\{([\w-]+)\}\}/g)) expect(meta.options?.some?.((o) => o.key === key), `{{${key}}} has no option in template.json.`);
  if (problems.length) stop(`Template "${id}" is not ready:\n- ${problems.join('\n- ')}`);

  const file = path.join(project, 'brand', brandId, 'guideline.html');
  if (!existsSync(file)) stop(`Brand "${brandId}" not found in ${project}/brand.`);
  const { data, files } = await load(file);
  const template = { ...meta, id, order: 100, html, css };
  data.templates = [...(data.templates ?? []).filter((t) => t.id !== id), template];
  await store(file, data, files);

  // Contoh dengan teks normal, sangat pendek, dan sangat panjang, untuk tiap pilihan tampilan.
  const long = 'Kalimat yang sengaja dibuat panjang sekali untuk melihat apakah teksnya masih muat dan tetap enak dibaca';
  const text = (kind) => Object.fromEntries(meta.fields.map((f) => [f.key, kind === 'short' ? 'Oke' : kind === 'long' ? (f.long ? `*Panjang*. ${long}. ${long}` : long.slice(0, 48)) : f.placeholder]));
  const variants = Math.min(7, Math.max(1, ...meta.options.map((o) => o.choices.length)));
  const options = (i) => Object.fromEntries(meta.options.map((o) => [o.key, o.choices[i % o.choices.length].value]));
  // Foto produk, bukan versi lain dari logo.
  const others = data.brand.assets.filter((a) => a.src !== data.brand.logo);
  const product = others.find((a) => !a.src.includes('logo')) ?? others[0];
  const photos = product && meta.photos.max ? [{ src: `brand:${product.src}`, transparent: product.transparent, x: 50, y: 50, zoom: 1 }] : [];
  const slide = (kind, i) => ({ id: `${kind}${i}`, template: id, text: text(kind), photos, inset: null, options: options(i) });
  const slides = [...Array.from({ length: variants }, (_, i) => slide('normal', i)), slide('short', 0), slide('long', 0), slide('long', 1)];
  const now = new Date().toISOString();
  const preview = path.join(project, 'brand', brandId, 'templates', id, 'preview', 'post.html');
  if (path.resolve(dir) !== path.dirname(path.dirname(preview))) await cp(dir, path.dirname(path.dirname(preview)), { recursive: true });
  await store(preview, { v: 1, kind: 'post', lang: data.lang, rev: 0, brand: data.brand, templates: [template], raw: data.raw, post: { id: 'preview', title: meta.name, brandId, createdAt: now, updatedAt: now, status: 'draf', date: null, caption: '', slides } }, files);
  console.log(`Template "${id}" saved to brand "${brandId}".`);
  console.log(`Preview: slides 1-${variants} normal text, ${variants + 1} short text, ${variants + 2}-${variants + 3} long text.`);
  await commandExport(preview);
}

/* ---------- kalender ---------- */

async function calendarData(project, embedFiles) {
  const entries = await listPosts(project);
  const files = {};
  const brands = new Map();
  const templates = new Map();
  for (const { data, files: own } of entries) {
    brands.set(data.brand.id, data.brand);
    (data.templates ?? []).forEach((t) => templates.set(t.id, t));
    if (!embedFiles) continue;
    const { id, slides } = data.post;
    for (const photo of slides[0] ? [...slides[0].photos, slides[0].inset] : []) {
      for (const src of photo ? [photo.src, photo.cutout] : []) if (src && own[src]) files[`${src.startsWith('brand:') ? data.brand.id : id}/${src}`] = own[src];
    }
    if (data.brand.logo) files[`${data.brand.id}/brand:${data.brand.logo}`] = own[`brand:${data.brand.logo}`];
  }
  const posts = entries.map(({ data }) => ({ ...data.post, slides: data.post.slides.map((s, i) => (i ? { id: s.id } : s)) }));
  // Versi kalender berubah setiap kali salah satu post berubah.
  const rev = parseInt(createHash('sha1').update(entries.map(({ data }) => `${data.post.id}:${data.rev}`).join()).digest('hex').slice(0, 8), 16);
  return { data: { v: 1, kind: 'calendar', lang: entries.at(-1)?.data.lang ?? 'id', rev, posts, brands: [...brands.values()], templates: [...templates.values()] }, files };
}

async function commandCalendar(project) {
  const { data, files } = await calendarData(project, true);
  const file = path.join(project, 'kalender.html');
  await writeAtomic(file, await compose(data, files));
  console.log(`Wrote ${path.relative(process.cwd(), file)} with ${data.posts.length} posts`);
}

/* ---------- server lokal ---------- */

const PAGE = /^(kalender\.html|posts\/[^/]+\/post\.html|brand\/[^/]+\/(guideline|templates\/[^/]+\/preview\/post)\.html)$/;

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    if ((size += chunk.length) > 200 * 1024 * 1024) stop('Too much data.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const BLOCKED = 'SANDBOX_BLOCKED: this sandbox does not allow this step. Ask the user to approve running this same command outside the sandbox. It only uses 127.0.0.1, a hidden browser and temporary files. If they decline, give them the HTML: "Export PNG" inside it makes the images.';

async function startServer(project, { port = 0, token = randomBytes(16).toString('hex'), onExported, onFailed } = {}) {
  const build = await buildId();
  let writes = Promise.resolve();
  const inOrder = (write) => {
    const job = writes.then(write);
    writes = job.catch(() => {});
    return job;
  };
  const pageFile = (name) => {
    if (!PAGE.test(name ?? '') || name.split('/').includes('..')) stop('Page not found.');
    return path.join(project, ...name.split('/'));
  };

  const api = {
    'GET ping': async () => ({ project, build }),
    'GET rev': async ({ page }) => ({ rev: page === 'kalender.html' ? (await calendarData(project, false)).data.rev : (await load(pageFile(page))).data.rev }),
    'PUT doc': async ({ page, req }) => {
      const { doc, files } = JSON.parse(await readBody(req));
      return inOrder(async () => {
        const old = await load(pageFile(page));
        if (doc.rev !== old.data.rev) stop('File ini baru diubah di tempat lain. Muat ulang halaman untuk melihat versi terbaru.');
        if (doc.kind !== old.data.kind) stop('Wrong page.');
        await store(pageFile(page), doc, { ...old.files, ...files });
        return { rev: doc.rev };
      });
    },
    'PUT plan': async ({ req }) => {
      const { id, status, date } = JSON.parse(await readBody(req));
      return inOrder(async () => (await setPlan(pageFile(`posts/${id}/post.html`), checkPlan({ status, date: date === null ? '' : date }))) && {});
    },
    'PUT png': async ({ page, query, req }) => {
      const name = query.get('name');
      if (!/^\d\d\.png$/.test(name)) stop('Bad file name.');
      await writeAtomic(path.join(path.dirname(pageFile(page)), name), await readBody(req));
      return {};
    },
    'POST exported': async ({ page, req }) => {
      const result = JSON.parse(await readBody(req));
      const dir = path.dirname(pageFile(page));
      for (const name of await readdir(dir)) if (/^\d\d\.png$/.test(name) && !result.names.includes(name)) await rm(path.join(dir, name));
      const { data } = await load(pageFile(page));
      if (data.post.caption) await writeAtomic(path.join(dir, 'caption.txt'), data.post.caption);
      onExported?.(result, data);
      return {};
    },
    'POST failed': async ({ req }) => (onFailed?.(JSON.parse(await readBody(req)).error), {}),
    'POST open': async ({ page }) => (openWithOs(path.dirname(pageFile(page))), {}),
  };

  let origin;
  const server = createServer(async (req, res) => {
    server.lastUsed = Date.now();
    const send = (status, type, body) => res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(body);
    try {
      // Hanya untuk komputer ini. Situs lain di browser tidak tahu token, dan tidak bisa membacanya.
      if (`http://${req.headers.host}` !== origin || (req.headers.origin && req.headers.origin !== origin)) return send(403, 'text/plain', 'Forbidden');
      const url = new URL(req.url, origin);
      const page = decodeURIComponent(url.pathname).slice(1);
      if (!page.startsWith('api/')) {
        if (!page) return res.writeHead(302, { location: '/kalender.html' }).end();
        if (req.method !== 'GET' || !PAGE.test(page)) return send(404, 'text/plain', 'Not found');
        const { data, files } = page === 'kalender.html' ? await calendarData(project, false) : await load(pageFile(page));
        return send(200, 'text/html; charset=utf-8', await compose(data, files, token));
      }
      const name = page.slice(4);
      const query = url.searchParams;
      if (name !== 'ping' && (req.headers['x-iqb-token'] ?? query.get('token')) !== token) return send(403, 'application/json', '{"error":"Forbidden"}');
      if (name === 'file' && req.method === 'GET') {
        const { files } = await load(pageFile(query.get('path')));
        const [, type, body] = /^data:([\w/+.-]+);base64,(.*)$/s.exec(files[query.get('key')] ?? '') ?? stop('Photo not found.');
        return send(200, type, Buffer.from(body, 'base64'));
      }
      const handler = api[`${req.method} ${name}`] ?? stop('Unknown request.');
      send(200, 'application/json', JSON.stringify(await handler({ page: query.get('path'), query, req })));
    } catch (e) {
      if (!(e instanceof Problem)) console.error(e);
      if (!res.headersSent) send(e instanceof Problem ? 409 : 500, 'application/json', JSON.stringify({ error: e.message }));
    }
  });
  server.lastUsed = Date.now();
  return new Promise((done, fail) => {
    server.once('error', (e) => fail(e.code === 'EPERM' || e.code === 'EACCES' ? new Problem(BLOCKED) : e));
    server.listen(port, '127.0.0.1', () => {
      origin = `http://127.0.0.1:${server.address().port}`;
      done({ server, origin, token });
    });
  });
}

function openWithOs(target) {
  const command = { darwin: 'open', win32: 'explorer' }[process.platform] ?? 'xdg-open';
  spawn(command, [target], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
}

/** Berubah setiap kali skill diperbarui. Server lama masih memegang halaman versi lama. */
const buildId = async () => (await stat(path.join(ASSETS, 'shell.html'))).mtimeMs;

const stateFile = (project) => path.join(os.tmpdir(), 'iqb-post', `${createHash('sha1').update(project).digest('hex').slice(0, 12)}.json`);

async function alive(project) {
  const state = await readJson(stateFile(project)).catch(() => null);
  if (!state) return null;
  const answer = await fetch(`http://127.0.0.1:${state.port}/api/ping`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json()).catch(() => null);
  return { ...state, running: answer?.project === project, build: answer?.build };
}

/** Proses latar yang menerima simpanan otomatis dari editor. Berhenti sendiri setelah 8 jam tidak dipakai. */
async function commandServe(project) {
  const before = await alive(project);
  if (before?.running) return;
  // Port dan token lama dipakai lagi, supaya tab editor yang masih terbuka langsung tersambung.
  const options = before ? { port: before.port, token: before.token } : {};
  const { server, token } = await startServer(project, options).catch(() => startServer(project, { token: options.token }));
  await mkdir(path.dirname(stateFile(project)), { recursive: true, mode: 0o700 });
  await writeFile(stateFile(project), JSON.stringify({ port: server.address().port, token, pid: process.pid }), { mode: 0o600 });
  setInterval(() => Date.now() - server.lastUsed > 8 * 3600_000 && process.exit(0), 60_000);
}

async function commandOpen(project, page = 'kalender.html', args = {}) {
  // Boleh ditulis dari folder proyek maupun dari folder kerja sekarang.
  const found = [path.resolve(project, page), path.resolve(page)].find((file) => existsSync(file));
  const name = (found ? path.relative(project, await realpath(found)) : page).split(path.sep).join('/');
  if (!PAGE.test(name)) stop(`Can't open "${page}". Use kalender.html, posts/<id>/post.html or brand/<id>/guideline.html inside the project.`);
  if (name !== 'kalender.html' && !existsSync(path.join(project, name))) stop(`File not found: ${name}`);
  let state = await alive(project);
  if (state?.running && state.build !== (await buildId())) {
    process.kill(state.pid);
    for (let i = 0; i < 20 && (await alive(project))?.running; i++) await new Promise((done) => setTimeout(done, 50));
    state = null;
  }
  if (!state?.running) {
    spawn(process.execPath, [SELF, 'serve', project], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    for (let i = 0; i < 40 && !state?.running; i++) {
      await new Promise((done) => setTimeout(done, 100));
      state = await alive(project);
    }
    if (!state?.running) stop(`The local editor could not start. In a sandbox: ${BLOCKED} Otherwise give the user the HTML file: it opens directly, and "Simpan HTML" keeps their changes.`);
  }
  const url = `http://127.0.0.1:${state.port}/${name.split('/').map(encodeURIComponent).join('/')}`;
  if (!args['no-browser']) openWithOs(url);
  console.log(`Editor: ${url}\nEdits save into the project automatically.`);
}

async function commandStop(project) {
  const state = await alive(project);
  if (state?.running) process.kill(state.pid);
  console.log(state?.running ? 'Stopped.' : 'Not running.');
}

/* ---------- PNG ---------- */

async function findBrowser() {
  const home = os.homedir();
  const inPath = (names) => (process.env.PATH ?? '').split(path.delimiter).flatMap((dir) => names.map((n) => path.join(dir, n)));
  const programs = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const chrome = {
    darwin: ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'].flatMap((n) => [`/Applications/${n}.app/Contents/MacOS/${n}`, `${home}/Applications/${n}.app/Contents/MacOS/${n}`]),
    win32: programs.flatMap((dir) => ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'].map((f) => path.join(dir, f))),
  }[process.platform] ?? inPath(['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']);
  const caches = [process.env.PLAYWRIGHT_BROWSERS_PATH, `${home}/Library/Caches/ms-playwright`, `${home}/.cache/ms-playwright`, process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'ms-playwright'), '/opt/pw-browsers', '/ms-playwright'];
  for (const cache of caches.filter(Boolean)) {
    const builds = (await readdir(cache).catch(() => [])).filter((n) => /^chromium(_headless_shell)?-\d+$/.test(n)).sort((a, b) => b.split('-').at(-1) - a.split('-').at(-1));
    for (const build of builds) {
      for (const dir of await readdir(path.join(cache, build)).catch(() => [])) {
        for (const bin of ['chrome-headless-shell', 'headless_shell', 'chrome', 'chrome-headless-shell.exe', 'chrome.exe', 'Chromium.app/Contents/MacOS/Chromium', 'Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing']) chrome.push(path.join(cache, build, dir, bin));
      }
    }
  }
  const firefox = {
    darwin: ['/Applications/Firefox.app/Contents/MacOS/firefox'],
    win32: programs.map((dir) => path.join(dir, 'Mozilla Firefox\\firefox.exe')),
  }[process.platform] ?? inPath(['firefox', 'firefox-esr']);
  const custom = process.env.IQB_BROWSER;
  if (custom) return { bin: custom, firefox: /firefox/i.test(custom) };
  const bin = chrome.find((f) => existsSync(f));
  if (bin) return { bin, firefox: false };
  const other = firefox.find((f) => existsSync(f));
  return other ? { bin: other, firefox: true } : null;
}

async function commandExport(file) {
  const target = path.resolve(file);
  const { data } = await load(target);
  if (data.kind !== 'post') stop(`${file} is not a post.`);
  const browser = await findBrowser();
  if (!browser) stop('NO_BROWSER: no Chrome, Edge, Chromium or Firefox found, so PNGs can\'t be made here. Give the user the HTML file: opening it and pressing "Export PNG" makes the same PNGs.');

  // Server sementara dengan folder post sebagai proyek, jadi file di mana pun bisa di-export.
  const dir = path.dirname(target);
  const stage = await mkdtemp(path.join(os.tmpdir(), 'iqb-export-'));
  await mkdir(path.join(stage, 'posts/x'), { recursive: true });
  await cp(target, path.join(stage, 'posts/x/post.html'));
  let child;
  try {
    const result = await new Promise((done, fail) => {
      const timer = setTimeout(() => fail(new Problem('Making the PNGs took longer than 90 seconds. Try again, or let the user press "Export PNG" in the HTML.')), 90_000);
      const finish = (f) => (value) => (clearTimeout(timer), f(value));
      startServer(stage, { onExported: (r) => finish(done)(r), onFailed: (e) => finish(fail)(new Problem(e)) }).then(({ server, origin }) => {
        const url = `${origin}/posts/x/post.html?export=1`;
        const profile = path.join(stage, 'profile');
        const flags = browser.firefox
          ? ['--headless', '--no-remote', '--profile', profile, url]
          : ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), url];
        mkdir(profile, { recursive: true }).then(() => {
          let log = '';
          child = spawn(browser.bin, flags, { stdio: ['ignore', 'ignore', 'pipe'] });
          child.stderr.on('data', (c) => (log = (log + c).slice(-1500)));
          child.on('error', (e) => finish(fail)(new Problem(`The browser could not start: ${e.message}`)));
          child.on('exit', (code) => finish(fail)(new Problem(code === null || /operation not permitted|permission denied/i.test(log) ? BLOCKED : `The browser closed early (${code}). ${log.trim().split('\n').at(-1) ?? ''}`)));
          child.server = server;
        });
      }, fail);
    });
    const made = result.names;
    for (const name of (await readdir(dir)).filter((n) => /^\d\d\.png$/.test(n))) if (!made.includes(name)) await rm(path.join(dir, name));
    for (const name of made) await cp(path.join(stage, 'posts/x', name), path.join(dir, name));
    if (data.post.caption) await writeAtomic(path.join(dir, 'caption.txt'), data.post.caption);
    // Foto yang baru dirapikan halaman ikut disimpan, kalau file aslinya belum berubah.
    const tidy = await load(path.join(stage, 'posts/x/post.html'));
    const now = await load(target);
    if (data.raw?.length && now.data.rev === data.rev) await store(target, { ...tidy.data, rev: data.rev }, tidy.files);
    console.log(`Made ${made.length} PNG in ${path.relative(process.cwd(), dir) || '.'}`);
    result.overflow.forEach((keys, i) => keys.length && console.log(`WARNING slide ${i + 1}: text too long in ${keys.join(', ')}. Shorten it.`));
  } finally {
    child?.removeAllListeners('exit');
    child?.server?.closeAllConnections?.();
    child?.server?.close();
    if (child && child.exitCode === null) {
      const gone = new Promise((done) => child.once('exit', done));
      child.kill('SIGKILL'); // profilnya sementara, jadi tidak ada yang perlu disimpan browser
      await Promise.race([gone, new Promise((done) => setTimeout(done, 3000))]);
    }
    await rm(stage, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  }
}

/* ---------- lain-lain ---------- */

function run(command, args, options = {}) {
  return new Promise((done, fail) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options });
    let out = '';
    child.stdout.on('data', (c) => (out += c));
    child.stderr.on('data', (c) => (out += c));
    child.on('error', fail);
    child.on('exit', (code) => (code === 0 ? done(out) : fail(new Error(out.trim().slice(-600) || `${command} failed`))));
  });
}

async function readJson(file) {
  const text = await readFile(file, 'utf8').catch(() => stop(`File not found: ${file}`));
  try {
    return JSON.parse(text);
  } catch (e) {
    return stop(`${file} is not valid JSON: ${e.message}`);
  }
}

async function commandDoctor() {
  const browser = await findBrowser();
  console.log(JSON.stringify({ node: process.version, platform: process.platform, pngWithoutUser: Boolean(browser), browser: browser?.bin ?? null }, null, 2));
}

const HELP = `IQB Post
  doctor                                 what works on this computer
  list <project>                         brands and posts
  brand <project> <brand.json>           create or update a brand guideline
  post <project> <post.json>             create or update a post
  read <file.html> [--out file.json]     data of a post or guideline, without photos
  photo <file.html> <key> <out>          take one embedded photo out
  export <post.html>                     PNGs and caption.txt next to the post
  open <project> [page] [--no-browser]   editor that saves by itself
  stop <project>                         stop that editor
  calendar <project>                     write kalender.html as a standalone file
  plan <post.html> [--status S] [--date D|none] [--tebar ID --at TIME --accounts a,b | --tebar none]
  template <project> <brand> <folder>    check, save and preview a custom template
  pack-brand <guideline.html> <out dir>  make a brand skill zip for claude.ai or ChatGPT
  cutout <photo> <out.png> [--yes]       remove the background`;

async function main([command, ...rest]) {
  const args = {};
  const words = [];
  for (let i = 0; i < rest.length; i++) {
    if (!rest[i].startsWith('--')) words.push(rest[i]);
    else if (['--yes', '--no-browser'].includes(rest[i])) args[rest[i].slice(2)] = true;
    else args[rest[i].slice(2)] = rest[++i] ?? stop(`${rest[i - 1]} needs a value.`);
  }
  const need = (n) => words.length >= n || stop(`Not enough arguments.\n\n${HELP}`);
  need(command && command in { list: 1, brand: 1, post: 1, open: 1, serve: 1, stop: 1, calendar: 1, template: 1 } ? 1 : 0);
  // Jalur asli, supaya folder lewat symlink tetap dikenali sebagai proyek yang sama.
  const root = path.resolve(words[0] ?? '.');
  const real = await realpath(root).catch(() => root);
  const project = () => real;
  switch (command) {
    case 'doctor': return commandDoctor();
    case 'list': return commandList(project());
    case 'brand': return need(2), commandBrand(project(), words[1]);
    case 'post': return need(2), commandPost(project(), words[1]);
    case 'read': return need(1), commandRead(words[0], args);
    case 'photo': return need(3), commandPhoto(...words);
    case 'export': return need(1), commandExport(words[0]);
    case 'open': return commandOpen(project(), words[1], args);
    case 'serve': return commandServe(project());
    case 'stop': return commandStop(project());
    case 'calendar': return commandCalendar(project());
    case 'plan': return need(1), commandPlan(words[0], args);
    case 'template': return need(3), commandTemplate(project(), words[1], words[2]);
    case 'pack-brand': return need(2), (await import('./pack.mjs')).packBrand(words[0], words[1], load);
    case 'cutout': return need(2), (await import('./cutout.mjs')).cutout(path.resolve(words[0]), path.resolve(words[1]), { yes: args.yes, run, stop });
    default: return console.log(HELP);
  }
}

main(process.argv.slice(2)).catch((e) => {
  const blocked = process.platform !== 'win32' && ['EPERM', 'EACCES'].includes(e.code) && ['export', 'open', 'cutout'].includes(process.argv[2]);
  console.error(blocked ? `ERROR: ${BLOCKED}` : e instanceof Problem ? `ERROR: ${e.message}` : e);
  process.exitCode = 1;
});
