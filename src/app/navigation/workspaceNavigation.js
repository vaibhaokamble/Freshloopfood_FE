export const navigationGroups = [
  { label: 'Home', items: [{ id: 'dashboard', label: 'My Store', icon: 'home' }] },
  { label: 'Sales', items: [{ id: 'sales', label: 'Sales & billing', icon: 'sales' }] },
  { label: 'Stock', items: [{ id: 'inventory', label: 'Inventory', icon: 'inventory' }, { id: 'products', label: 'Products', icon: 'products' }] },
  { label: 'Purchasing', items: [{ id: 'purchase-orders', label: 'Purchase orders', icon: 'orders' }, { id: 'receiving', label: 'Receive stock', icon: 'receiving' }, { id: 'suppliers', label: 'Suppliers', icon: 'suppliers' }, { id: 'supplier-returns', label: 'Supplier returns', icon: 'returns' }] },
  { label: 'Insights', items: [{ id: 'risk', label: 'Expiry & risk', icon: 'risk' }, { id: 'waste', label: 'Waste management', icon: 'waste' }] },
  { label: 'Administration', items: [{ id: 'team', label: 'Team & access', icon: 'team' }] },
];
const clerkPages = ['sales', 'inventory', 'products'];
export function canNavigate(role, id) {
  if (!['ADMIN', 'MANAGER', 'CLERK'].includes(role)) return false;
  return navigationGroups.some(group => group.items.some(item => item.id === id))
    && (role !== 'CLERK' || clerkPages.includes(id)) && (id !== 'team' || role === 'ADMIN');
}
export function getNavigation(role) {
  return navigationGroups.map(group => ({ ...group, items: group.items.filter(item => canNavigate(role, item.id)) })).filter(group => group.items.length);
}
export function getQuickActions(role) {
  return [
    { id: 'sale', label: 'New sale', section: 'sales', icon: 'sales' },
    { id: 'product', label: 'Add product', section: 'products', dialog: 'createProduct', icon: 'products', admin: true },
    { id: 'receive', label: 'Receive stock', section: 'receiving', icon: 'receiving' },
    { id: 'order', label: 'Create purchase order', section: 'purchase-orders', icon: 'orders' },
    { id: 'supplier', label: 'Add supplier', section: 'suppliers', dialog: 'createSupplier', icon: 'suppliers', admin: true },
    { id: 'waste', label: 'Record waste', section: 'waste', icon: 'waste' },
  ].filter(action => canNavigate(role, action.section) && (!action.admin || role === 'ADMIN'));
}
