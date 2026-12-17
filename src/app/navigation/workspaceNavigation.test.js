import test from 'node:test';
import assert from 'node:assert/strict';
import { canNavigate, getNavigation, getQuickActions } from './workspaceNavigation.js';

test('cashier navigation stays limited to existing sales, stock and product access', () => {
  assert.deepEqual(getNavigation('CLERK').flatMap(group => group.items.map(item => item.id)), ['sales', 'inventory', 'products']);
  assert.deepEqual(getQuickActions('CLERK').map(action => action.id), ['sale']);
  assert.equal(canNavigate('CLERK', 'team'), false);
});
test('manager can operate stock but cannot create catalog records or manage team', () => {
  assert.equal(canNavigate('MANAGER', 'receiving'), true);
  assert.equal(canNavigate('MANAGER', 'supplier-returns'), true);
  assert.equal(canNavigate('MANAGER', 'team'), false);
  assert.deepEqual(getQuickActions('MANAGER').map(action => action.id), ['sale', 'receive', 'order', 'waste']);
});
test('admin has all six quick actions and team access', () => {
  assert.equal(getQuickActions('ADMIN').length, 6);
  assert.equal(canNavigate('ADMIN', 'team'), true);
});
test('unsupported routes and portal roles do not become staff navigation', () => {
  for (const role of ['SUPPLIER', 'CUSTOMER', 'UNKNOWN']) {
    assert.deepEqual(getNavigation(role), []);
    assert.deepEqual(getQuickActions(role), []);
  }
  for (const id of ['settings', 'stock-adjustment', 'design-system']) assert.equal(canNavigate('ADMIN', id), false);
  assert.equal(canNavigate('CLERK', 'supplier-returns'), false);
});
