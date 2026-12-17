import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test('shell rendering preserves role visibility, accessible controls and child content', async () => {
  const server = await createServer({ configFile: false, plugins: [react()], cacheDir: 'node_modules/.vite-shell-tests', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { default: Shell } = await server.ssrLoadModule('/src/app/layouts/ApplicationShell.jsx');
    const render = role => renderToStaticMarkup(createElement(Shell, {
      user: { role, username: 'Test user', store: { name: 'Test store' } }, section: 'inventory',
      onNavigate() {}, onAction() {}, onRecord() {}, onLogout() {},
    }, createElement('section', null, 'Existing inventory page')));
    const admin = render('ADMIN');
    assert.match(admin, /Existing inventory page/);
    assert.match(admin, /aria-label="Team &amp; access"/);
    assert.match(admin, /aria-label="Search your store"/);
    assert.match(admin, /aria-label="Quick create"/);
    assert.match(admin, /aria-current="page"/);
    const manager = render('MANAGER');
    assert.doesNotMatch(manager, /aria-label="Team &amp; access"/);
    assert.match(manager, /aria-label="Purchase orders"/);
    const clerk = render('CLERK');
    assert.doesNotMatch(clerk, /aria-label="Purchase orders"|aria-label="Suppliers"|aria-label="Team &amp; access"/);
    assert.match(clerk, /aria-label="Inventory"/);
    const { ProductImage } = await server.ssrLoadModule('/src/shared/components/images/ProductImage.jsx');
    const image = renderToStaticMarkup(createElement(ProductImage, { name: 'Milk', category: 'Dairy', size: 48 }));
    assert.match(image, /Milk illustration/);
    assert.match(image, /data:image\/svg\+xml/);
    assert.match(image, /loading="lazy"/);
  } finally { await server.close(); }
});
