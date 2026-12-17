import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test('authentication UI preserves account choices, input contracts and recovery states', async t => {
  const server = await createServer({ configFile: false, plugins: [react()], cacheDir: 'node_modules/.vite-auth-tests', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  const render = async (name, props = {}) => {
    const { default: Component } = await server.ssrLoadModule(`/src/features/auth/${name}.jsx`);
    return renderToStaticMarkup(createElement(Component, props));
  };
  try {
    await t.test('sign-in keeps all five roles and announces session and verification notices', async () => {
      const html = await render('SignInPage', { sessionExpired: true, notice: 'Your email is verified.' });
      assert.equal((html.match(/type="radio"/g) || []).length, 5);
      for (const role of ['ADMIN','MANAGER','CLERK','SUPPLIER','CUSTOMER']) assert.match(html, new RegExp(`value="${role}"`));
      assert.match(html, /autoComplete="current-password"/);
      assert.match(html, /role="status">Your session ended/);
      assert.match(html, /role="status">Your email is verified/);
      assert.match(html, /Join your store/);
    });
    await t.test('owner signup retains backend-compatible constraints and associated labels', async () => {
      const html = await render('SignUpPage');
      const input = name => html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))?.[0] || '';
      assert.match(input('storeName'), /maxLength="120"/);
      assert.match(input('username'), /minLength="3"[^>]*maxLength="40"/);
      assert.match(input('password'), /minLength="12"[^>]*maxLength="128"/);
      assert.match(html, /for="confirm-password"/);
      assert.match(html, /aria-describedby="username-help"/);
      assert.doesNotMatch(html, /aria-describedby="username-help username-error"/);
    });
    await t.test('verification preserves six-digit autofill, cooldown and disabled empty-code submission', async () => {
      const html = await render('EmailVerificationPage', { email: 'test@example.invalid' });
      assert.match(html, /test@example.invalid/);
      assert.match(html, /inputMode="numeric"[^>]*autoComplete="one-time-code"[^>]*pattern="\[0-9\]\{6\}"/);
      assert.match(html, /disabled="">Verify email/);
      assert.match(html, /Resend code in 60s/);
      assert.match(html, /Use another email/);
      assert.match(html, /aria-current="step"/);
    });
    await t.test('verification and reset request email before displaying credential fields', async () => {
      const verification = await render('EmailVerificationPage');
      const recovery = await render('PasswordResetPage');
      assert.match(verification, /Send verification code/);
      assert.doesNotMatch(verification, /id="verification-code"/);
      assert.match(recovery, /id="reset-email"[^>]*type="email"/);
      assert.doesNotMatch(recovery, /id="reset-password"/);
    });
    await t.test('password controls link help and errors, remain masked and respect busy state', async () => {
      const { PasswordField } = await server.ssrLoadModule('/src/features/auth/AuthControls.jsx');
      const html = renderToStaticMarkup(createElement(PasswordField, { id: 'test-password', label: 'New password', help: 'Use 12 characters.', error: 'Choose a longer password.', disabled: true, minLength: 12, maxLength: 72 }));
      assert.match(html, /type="password"/);
      assert.match(html, /aria-invalid="true"/);
      assert.match(html, /aria-describedby="test-password-help test-password-error"/);
      assert.match(html, /id="test-password-error"[^>]*role="alert"/);
      assert.match(html, /disabled="" aria-label="Show new password"/);
    });
    await t.test('join entry distinguishes invitation links from customer store links', async () => {
      const previousWindow = globalThis.window;
      try {
        globalThis.window = { location: { hash: '' } };
        assert.match(await render('JoinAccountPage'), /Invitation link or code/);
        globalThis.window = { location: { hash: '#store=test-store' } };
        const html = await render('JoinAccountPage');
        assert.match(html, /Store signup link or store code/);
        assert.match(html, /value="customer" selected=""/);
        assert.doesNotMatch(html, /id="join-password"/);
      } finally {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
      }
    });
  } finally { await server.close(); }
});
