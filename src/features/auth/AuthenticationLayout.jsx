import { useEffect, useRef } from 'react';
import { Sprout, PackageCheck, ShoppingBasket, Leaf, ArrowUpRight } from 'lucide-react';
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';
import './authentication.css';

export default function AuthenticationLayout({ children, audience, steps, currentStep = 0 }) {
  const formArea = useRef(null);
  useEffect(() => {
    const heading = formArea.current?.querySelector('h1');
    heading?.focus({ preventScroll: true });
  }, [currentStep]);
  const supplier = audience === 'SUPPLIER';
  const customer = audience === 'CUSTOMER';
  const items = supplier
    ? [[PackageCheck, 'Orders in one place', 'See what the store has requested from you.'], [ShoppingBasket, 'Every delivery, clearer', 'Follow received and remaining quantities.']]
    : customer
      ? [[ShoppingBasket, 'Meet your local favourites', 'Browse your store’s products and prices.'], [Leaf, 'A familiar place to shop', 'Join the store using its signup link.']]
      : [[PackageCheck, 'Know what’s on your shelves', 'Keep products, quantities and batches together.'], [ShoppingBasket, 'Make everyday work simpler', 'Move smoothly from receiving to selling.'], [Leaf, 'Give good food a better chance', 'Spot expiry risks and keep track of waste.']];
  return <main className="fl-auth">
    <aside className="fl-auth-story" aria-label="About FreshLoop">
      <div className="fl-auth-brand"><span><Sprout size={26} /></span><strong>FreshLoop<small>YOUR EVERYDAY, SIMPLIFIED</small></strong></div>
      <div className="fl-auth-story-copy"><span className="fl-auth-eyebrow">{supplier ? 'GROWING TOGETHER' : customer ? 'YOUR NEIGHBOURHOOD STORE' : 'FRESH THINKING. EVERY DAY.'}</span>
        <h2>{supplier ? <>Good partnerships.<br />Clearer deliveries.</> : customer ? <>Your store.<br />A little closer.</> : <>A fresh start.<br />A better store day.</>}</h2>
        <p>{supplier ? 'Stay connected to the stores you supply.' : customer ? 'Discover the products your local store has to offer.' : 'Less time keeping track. More time taking care of your store.'}</p>
      </div>
      <div className="fl-auth-illustration" aria-hidden="true"><div className="fl-auth-awning">FRESH MARKET <Sprout size={18} /></div><div className="fl-auth-groceries"><ProductImage category="Vegetables" size={120} /><ProductImage category="Dairy" size={120} /><ProductImage category="Bakery" size={120} /></div><div className="fl-auth-shelf" /><span className="fl-auth-note"><Leaf size={16} /> A little less waste. A lot more possibility.</span></div>
      <ul className="fl-auth-benefits">{items.map(([Icon, title, text]) => <li key={title}><Icon size={20} /><div><strong>{title}</strong><p>{text}</p></div></li>)}</ul>
      <footer>Made for the people behind every store. <ArrowUpRight size={16} /></footer>
    </aside>
    <div className="fl-auth-workspace"><div className="fl-auth-mobile-brand"><Sprout size={24} />FreshLoop</div>
      {steps && <ol className="fl-auth-steps" aria-label="Account setup progress">{steps.map((step, index) => <li key={step} aria-current={index === currentStep ? 'step' : undefined} className={index < currentStep ? 'is-complete' : ''}><span>{index + 1}</span>{step}</li>)}</ol>}
      <div className="fl-auth-form-area" ref={formArea}>{children}</div>
      <footer className="fl-auth-footer"><Sprout size={15} /> FreshLoop · Your store, thoughtfully organised.</footer>
    </div>
  </main>;
}
