import { Sprout } from "lucide-react";

export default function AuthenticationLayout({ children }) {
  return <main className="sign-in-page">
    <div className="sign-in-brand"><Sprout size={24} /> FreshLoop<span>.</span></div>
    <div className="sign-in-content">
      {children}
      <aside className="sign-in-story" aria-label="FreshLoop workflow">
        <span>From delivery to decision</span>
        <h2>Know what is on the shelf.</h2>
        <ol>
          <li><b>01</b><div><strong>Receive by batch</strong><p>Keep quantity and expiry together.</p></div></li>
          <li><b>02</b><div><strong>Sell eligible stock</strong><p>Use the earliest expiry first.</p></div></li>
          <li><b>03</b><div><strong>Review the risk</strong><p>See what may remain before it expires.</p></div></li>
        </ol>
      </aside>
    </div>
    <small>FreshLoop · Store operations</small>
  </main>;
}
