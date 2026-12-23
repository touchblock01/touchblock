import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatWhiteLabelCopyright,
  hashPassword,
  isAdminRoute,
  isSafeImageUrl,
  isValidSupabaseUrl,
  validateImageFile,
  verifyPassword,
} from './security.ts';

test('isSafeImageUrl allows safe URLs and blocks dangerous schemes', () => {
  assert.equal(isSafeImageUrl('https://cdn.example.com/item.jpg'), true);
  assert.equal(isSafeImageUrl('http://localhost:3000/img.png'), true);
  assert.equal(isSafeImageUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeImageUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('//evil.com/x.png'), false);
  assert.equal(isSafeImageUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeImageUrl(''), false);
});

test('isAdminRoute matches /admin and #/admin variants only', () => {
  assert.equal(isAdminRoute('/admin', ''), true);
  assert.equal(isAdminRoute('/admin/', ''), true);
  assert.equal(isAdminRoute('/admin/orders', ''), true);
  assert.equal(isAdminRoute('/', '#/admin'), true);
  assert.equal(isAdminRoute('/', '#/admin/'), true);
  assert.equal(isAdminRoute('/', '#/admin/settings'), true);
  assert.equal(isAdminRoute('/', '#collection'), false);
  assert.equal(isAdminRoute('/products', ''), false);
  assert.equal(isAdminRoute('/administrator', ''), false);
});

test('validateImageFile enforces MIME allowlist and 5MB cap', () => {
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 1024 }).ok, true);
  assert.equal(validateImageFile({ type: 'image/webp', size: 5 * 1024 * 1024 }).ok, true);
  assert.equal(validateImageFile({ type: 'image/svg+xml', size: 100 }).ok, false);
  assert.equal(validateImageFile({ type: 'text/html', size: 100 }).ok, false);
  assert.equal(validateImageFile({ type: 'image/png', size: 5 * 1024 * 1024 + 1 }).ok, false);
  assert.equal(validateImageFile({ type: 'image/png', size: 0 }).ok, false);
});

test('isValidSupabaseUrl accepts https URLs only', () => {
  assert.equal(isValidSupabaseUrl('https://abcdefgh.supabase.co'), true);
  assert.equal(isValidSupabaseUrl('http://insecure.supabase.co'), false);
  assert.equal(isValidSupabaseUrl('not-a-url'), false);
});

test('hashPassword and verifyPassword use salted PBKDF2-SHA-256 correctly', async () => {
  const first = await hashPassword('StrongPass!2026');
  const second = await hashPassword('StrongPass!2026');

  assert.notEqual(first.saltHex, second.saltHex);
  assert.notEqual(first.hashHex, second.hashHex);
  assert.equal(await verifyPassword('StrongPass!2026', first.hashHex, first.saltHex), true);
  assert.equal(await verifyPassword('WrongPass!2026', first.hashHex, first.saltHex), false);
});

test('formatWhiteLabelCopyright falls back to dynamic store name', () => {
  assert.equal(formatWhiteLabelCopyright('© 2026 Jaipur Loom', 'Other'), '© 2026 Jaipur Loom');
  assert.match(formatWhiteLabelCopyright('', 'Jaipur Loom'), /Jaipur Loom/);
});
