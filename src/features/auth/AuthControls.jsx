import { useState } from 'react';
import { Eye, EyeOff, Store, Users, ShoppingBasket, Truck, ShoppingBag } from 'lucide-react';
import { roleLabels } from './accessApi.js';

export function PasswordField({ id, label = 'Password', help, error, ...props }) {
  const [visible, setVisible] = useState(false);
  const describedBy = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return <div className="fl-auth-field"><label htmlFor={id}>{label}</label><div className="password-control"><input {...props} id={id} type={visible ? 'text' : 'password'} aria-invalid={Boolean(error)} aria-describedby={describedBy} /><button type="button" disabled={props.disabled} aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{help && <span id={`${id}-help`} className="field-help">{help}</span>}{error && <span id={`${id}-error`} className="field-error" role="alert">{error}</span>}</div>;
}
const icons = { ADMIN: Store, MANAGER: Users, CLERK: ShoppingBasket, SUPPLIER: Truck, CUSTOMER: ShoppingBag };
export function AccountTypePicker({ value, onChange, disabled }) {
  return <fieldset className="fl-account-types"><legend>How do you use FreshLoop?</legend><div>{Object.entries(roleLabels).map(([role, label]) => { const Icon = icons[role]; return <label key={role} className={role === value ? 'is-selected' : ''}><input type="radio" name="account-type" value={role} checked={value === role} onChange={() => onChange(role)} disabled={disabled} /><Icon size={19} /><span>{label}</span></label>; })}</div></fieldset>;
}
