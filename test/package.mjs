import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildThemePackage } from '../studio/scripts/theme-core.mjs';

const { bundle } = await buildThemePackage('diana-porcelain');
const filename = 'packages/Diana-Communication-5.3.0.codex-theme';
const packaged = JSON.parse(await readFile(filename, 'utf8'));
assert.equal(bundle.manifest.version, '5.3.0');
assert.equal(bundle.manifest.design.mode, 'light');
assert.equal(bundle.manifest.id, 'diana-porcelain');
assert.equal(bundle.css === packaged.css, true, 'Styles differ from the distributed package');
assert.equal(bundle.art.base64 === packaged.art.base64, true, 'Artwork differs from the distributed package');
assert.deepEqual(bundle.manifest, packaged.manifest);
assert.match(bundle.css, /@keyframes lunar-earth/);
assert.match(bundle.css, /@keyframes lunar-moon/);
const { bundle: night } = await buildThemePackage('diana-night');
const nightFile = JSON.parse(await readFile('packages/Guihang-Night-5.3.0.codex-theme', 'utf8'));
assert.equal(night.manifest.design.mode, 'dark');
assert.equal(night.manifest.id, 'diana-night');
assert.deepEqual(night.manifest.design.palette, {
  accent:'#61B8EE', support:'#D8A936', surface:'#16191B', ink:'#C3CDCB'
});
assert.match(night.css, /--dock:#334D8C/i);
assert.match(night.css, /--panel-gold:#D8A936/i);
assert.equal(night.manifest.quality.checks.every(item => item.pass), true);
assert.deepEqual(night.manifest, nightFile.manifest);
assert.equal(night.css === nightFile.css, true);
assert.equal(night.art.base64 === nightFile.art.base64, true);
assert.match(night.css, /color-scheme: dark/);
assert.match(night.css, /@keyframes lunar-earth/);
assert.match(night.css, /@keyframes lunar-moon/);
console.log('5.3.0 day and night packages, artwork and CSS verified.');
