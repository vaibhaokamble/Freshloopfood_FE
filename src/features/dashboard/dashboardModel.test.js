import test from 'node:test';
import assert from 'node:assert/strict';
import { businessDateOf, expiringBatches, inventoryValue, recentActivity, reorderSuggestions, salesTrend } from './dashboardModel.js';

test('inventory value uses all on-hand batches and exact paise', () => {
  assert.equal(inventoryValue([{ availableQuantity: 3, unitCost: '20.25' }, { availableQuantity: 2, unitCost: '0.10' }]), '60.95');
  assert.equal(inventoryValue([{ availableQuantity: 1, unitCost: null }]), null);
});
test('sales trend respects store timezone and saved totals', () => {
  const sales = [{ createdAt: '2026-12-15T20:00:00Z', total: '12.25' }, { createdAt: '2026-12-16T01:00:00Z', total: '0.10' }];
  assert.equal(businessDateOf(sales[0].createdAt, 'Asia/Kolkata'), '2026-12-16');
  assert.deepEqual(salesTrend(sales, '2026-12-16', 'Asia/Kolkata').at(-1), { date: '2026-12-16', value: '12.35', count: 2 });
});
test('attention list prioritizes expiry and associates open orders by SKU', () => {
  const batches = [{ id: 'b1', sku: 'MILK', unit: 'packs', productName: 'Milk', availableQuantity: 4, expiresOn: '2026-12-17' }, { id: 'b2', productName: 'Bread', availableQuantity: 0, expiresOn: '2026-12-16' }];
  assert.equal(expiringBatches(batches, '2026-12-16').length, 1);
  const alerts = [{ id: 'a1', batchId: 'b1', sku: 'MILK', conditionActive: true }, { id: 'a2', sku: 'MILK', conditionActive: true }];
  assert.deepEqual(reorderSuggestions(alerts, batches, [{ sku: 'MILK', remainingQuantity: 8 }]).map(item => item.outstanding), [8]);
});
test('recent activity combines sales and waste in recorded order', () => {
  assert.deepEqual(recentActivity([{ id: 's1', createdAt: '2026-12-16T10:00:00Z', total: '20.00' }], [{ id: 'w1', createdAt: '2026-12-16T11:00:00Z', totalCost: '2.00' }]).map(item => item.kind), ['waste', 'sale']);
});
