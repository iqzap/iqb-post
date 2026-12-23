// Hapus background. macOS memakai Vision bawaan sistem. OS lain memakai ISNet, yang perlu diunduh sekali.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CACHE = path.join(os.homedir(), '.cache', 'iqb-post');
const MODEL = {
  file: path.join(CACHE, 'isnet-general-use.onnx'),
  url: 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx',
  sha256: '60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a',
};
const PACKAGES = ['onnxruntime-node@1.31.1', 'sharp@0.35.6'];

export async function cutout(input, output, { yes, run, stop }) {
  if (!existsSync(input)) stop(`File not found: ${input}`);
  await mkdir(path.dirname(output), { recursive: true });
  if (process.platform === 'darwin' && process.env.IQB_CUTOUT !== 'isnet' && (await vision(input, output, run, stop))) return done(output);

  const modules = path.join(CACHE, 'node_modules');
  const ready = existsSync(MODEL.file) && existsSync(path.join(modules, 'onnxruntime-node')) && existsSync(path.join(modules, 'sharp'));
  if (!ready && !yes) {
    stop(`NEEDS_OK: the first background removal downloads the ISNet model (170 MB, from github.com/danielgatis/rembg) and two npm packages (${PACKAGES.join(', ')}) into ${CACHE}. Ask the user, then run again with --yes.`);
  }
  if (!ready) await install(run, stop);
  await isnet(input, output);
  done(output);
}

const done = (output) => console.log(`Wrote ${output}\nLook at it next to the original before using it.`);

/** false berarti alat Swift tidak ada, jadi lanjut ke ISNet. */
async function vision(input, output, run, stop) {
  const source = path.join(path.dirname(fileURLToPath(import.meta.url)), 'vision.swift');
  const bin = path.join(CACHE, `vision-${createHash('sha1').update(await readFile(source)).digest('hex').slice(0, 8)}`);
  if (!existsSync(bin)) {
    // Tanpa Command Line Tools, memanggil swiftc memunculkan jendela pemasangan di layar pengguna.
    if (!(await run('xcode-select', ['-p']).catch(() => null))) return false;
    await mkdir(CACHE, { recursive: true });
    if (!(await run('swiftc', ['-O', source, '-o', bin]).then(() => true, () => false))) return false;
  }
  await run(bin, [input, output]).catch((e) => stop(e.message.includes('NO_SUBJECT') ? 'NO_SUBJECT: no clear person or object found in this photo. Use another photo or a template without cutout.' : e.message));
  return true;
}

async function install(run, stop) {
  await mkdir(CACHE, { recursive: true });
  if (!existsSync(path.join(CACHE, 'package.json'))) await writeFile(path.join(CACHE, 'package.json'), '{"private":true}');
  await run('npm', ['install', '--no-audit', '--no-fund', ...PACKAGES], { cwd: CACHE, shell: process.platform === 'win32' }).catch((e) => stop(`BLOCKED: npm could not install the packages. Use a template without cutout, or a transparent PNG. ${e.message}`));
  if (existsSync(MODEL.file)) return;
  const res = await fetch(MODEL.url).catch(() => null);
  if (!res?.ok) stop('BLOCKED: the model can\'t be downloaded here. Use a template without cutout, or a transparent PNG.');
  const body = Buffer.from(await res.arrayBuffer());
  if (createHash('sha256').update(body).digest('hex') !== MODEL.sha256) stop('The downloaded model is damaged. Try again.');
  const dir = await mkdtemp(path.join(CACHE, 'part-'));
  await writeFile(path.join(dir, 'model'), body);
  await rename(path.join(dir, 'model'), MODEL.file);
  await rm(dir, { recursive: true });
}

const SIZE = 1024;

async function isnet(input, output) {
  const require = createRequire(path.join(CACHE, 'package.json'));
  const { InferenceSession, Tensor } = require('onnxruntime-node');
  const sharp = require('sharp');
  const session = await InferenceSession.create(MODEL.file, { enableCpuMemArena: false, logSeverityLevel: 3 });
  const { data, info } = await sharp(input).rotate().removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const raw = { width, height, channels: 3 };
  const rgb = await sharp(data, { raw }).resize(SIZE, SIZE, { fit: 'fill' }).raw().toBuffer();
  const n = SIZE * SIZE;
  const pixels = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) pixels[c * n + i] = rgb[i * 3 + c] / 255 - 0.5;

  const result = await session.run({ [session.inputNames[0]]: new Tensor('float32', pixels, [1, 3, SIZE, SIZE]) });
  const values = result[session.outputNames[0]].data;
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const mask = Buffer.alloc(n);
  for (let i = 0; i < n; i++) {
    const v = (values[i] - min) / (max - min || 1);
    mask[i] = v < 0.05 ? 0 : Math.round(255 * v); // buang kabut tipis di background
  }
  const alpha = await sharp(mask, { raw: { width: SIZE, height: SIZE, channels: 1 } }).resize(width, height, { fit: 'fill' }).toColourspace('b-w').raw().toBuffer();
  await sharp(data, { raw }).joinChannel(alpha, { raw: { width, height, channels: 1 } }).png().toFile(output);
}
