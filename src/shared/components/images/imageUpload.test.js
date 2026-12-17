import test from 'node:test';
import assert from 'node:assert/strict';
import { validateImage } from './imageUpload.js';
import { categories, groceryIllustration } from './groceryIllustrations.js';

test('photos accept supported raster formats and reject unsafe or oversized files', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp']) assert.equal(validateImage({ type, size: 1024 }), '');
  for (const type of ['image/svg+xml', 'text/html', 'image/gif']) assert.match(validateImage({ type, size: 20 }), /JPG, PNG or WebP/);
  assert.match(validateImage({ type: 'image/jpeg', size: 10 * 1024 * 1024 + 1 }), /10 MB/);
  assert.match(validateImage(null), /Choose/);
});
test('all ten categories have distinct local illustrations and unknown values safely fall back', () => {
  assert.equal(categories.length, 10);
  const images = categories.map(groceryIllustration);
  assert.equal(new Set(images).size, 10);
  assert.ok(images.every(image => image.startsWith('data:image/svg+xml;')));
  assert.equal(groceryIllustration('<script>'), groceryIllustration('Packaged Foods'));
});
