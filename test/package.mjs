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
console.log('5.3.0 package, artwork and CSS verified.');
