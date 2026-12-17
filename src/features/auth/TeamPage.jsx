import { useEffect, useState } from "react";
import { apiRequest } from "../../shared/api/httpClient.js";
import { loadCatalogOptions } from "../inventory/inventoryApi.js";
import { accessLink, roleLabels } from "./accessApi.js";
import Modal from "../../shared/components/Modal.jsx";
import './teamWorkspace.css';

export default function TeamPage({ user }) {
  const [role, setRole] = useState("MANAGER"), [email, setEmail] = useState(""), [supplierId, setSupplierId] = useState("");
  const [suppliers, setSuppliers] = useState([]), [members, setMembers] = useState(null), [invitations, setInvitations] = useState(null);
  const [memberPage, setMemberPage] = useState(0), [invitePage, setInvitePage] = useState(0), [revision, setRevision] = useState(0);
  const [link, setLink] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    setMembers(null); setInvitations(null); setError("");
    Promise.all([
      apiRequest("/team/members?page=" + memberPage, { signal: controller.signal }),
      apiRequest("/team/invitations?page=" + invitePage, { signal: controller.signal }),
      loadCatalogOptions("suppliers", controller.signal),
    ]).then(([accounts, invites, vendors]) => { if (!controller.signal.aborted) { setMembers(accounts); setInvitations(invites); setSuppliers(vendors.filter(value => value.active)); } })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [memberPage, invitePage, revision]);
  async function invite(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setLink("");
    try {
      const result = await apiRequest("/team/invitations", {
        method: "POST", body: { email, role, supplierId: role === "SUPPLIER" ? supplierId : null },
      });
      setLink(accessLink("invite", result.token));
      setNotice("Invitation created for " + email + ". Copy and send this private link to that person. It expires in 72 hours.");
      setRevision(value => value + 1);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  async function applyAction() {
    setBusy(true); setError("");
    try {
      await apiRequest(confirmation.path, { method: confirmation.method });
      setConfirmation(null); setRevision(value => value + 1); setNotice("Access updated.");
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  function pager(data, page, update) {
    return <div className="access-pagination"><button className="button secondary" disabled={page === 0 || busy} onClick={() => update(page - 1)}>Previous</button>
      <span>Page {page + 1} of {Math.max(1, data.totalPages)}</span>
      <button className="button secondary" disabled={page + 1 >= data.totalPages || busy} onClick={() => update(page + 1)}>Next</button></div>;
  }
  return <div className="access-page fl-team"><header className="fl-module-intro"><span className="fl-eyebrow">TEAM & ACCESS</span><h1>The right access for every person.</h1><p>Invite staff or suppliers, review account status, and remove access when needed.</p></header>
    {error && <div role="alert" className="error-notice">{error}<button className="text-button" onClick={() => setRevision(value => value + 1)}>Reload</button></div>}
    {notice && <p role="status">{notice}</p>}
    <section className="access-card">
      <h2>Invite someone to your store</h2>
      <p>They choose their own password and verify their email before signing in.</p>
      <form className="access-form" onSubmit={invite}>
        <label>Email<input type="email" required maxLength={254} value={email} disabled={busy} onChange={event => setEmail(event.target.value)} /></label>
        <label>Access<select value={role} disabled={busy} onChange={event => setRole(event.target.value)}>
          <option value="MANAGER">Storekeeper</option><option value="CLERK">Cashier</option><option value="SUPPLIER">Supplier</option>
        </select></label>
        <p>{role === "MANAGER" ? "Manages deliveries, stock counts, purchase orders, waste and risk reviews."
          : role === "CLERK" ? "Records sales and looks up products and stock."
          : "Views orders placed with the selected supplier."}</p>
        {role === "SUPPLIER" && <label>Supplier<select required value={supplierId} disabled={busy} onChange={event => setSupplierId(event.target.value)}>
          <option value="">Choose a supplier</option>{suppliers.map(value => <option key={value.id} value={value.id}>{value.name}</option>)}
        </select><span className="field-help">Create the supplier in Suppliers first if they are missing.</span></label>}
        <button className="button primary" disabled={busy}>{busy ? "Saving…" : "Create invitation link"}</button>
      </form>
      {link && <label className="access-link">Private invitation link<input readOnly value={link} onFocus={event => event.target.select()} />
        <button className="button secondary" onClick={() => navigator.clipboard.writeText(link).then(() => setNotice("Invitation link copied.")).catch(() => setNotice("Select and copy the invitation link above."))}>Copy link</button></label>}
    </section>
    <section className="access-card">
      <h2>Customer signup</h2><p>Share this store link with customers so they can create an account and browse your products.</p>
      <label className="access-link">Customer signup link<input readOnly value={accessLink("store", user.store.id)} onFocus={event => event.target.select()} /></label>
    </section>
    <section className="access-card"><h2>Store accounts</h2>
      {members ? <>{members.items.map(member => <div className="access-row" key={member.id}>
        <div className="fl-team-person"><span className="fl-team-avatar" aria-hidden="true">{member.username.slice(0, 2).toUpperCase()}</span><span><strong>{member.username}</strong><p>{member.email || "Email not set"} · {roleLabels[member.role]} · {member.accessRevoked ? "Access removed" : member.active ? "Active" : "Awaiting email verification"}</p></span></div>
        {member.role !== "ADMIN" && !member.accessRevoked && <button className="button secondary" disabled={busy} onClick={() => setConfirmation({
          label: "Remove access for " + member.username + "? They will be signed out and unable to sign in.",
          path: "/team/members/" + member.id + "/disable", method: "POST",
        })}>Remove access</button>}
      </div>)}{pager(members, memberPage, setMemberPage)}</> : <p role="status">Loading accounts…</p>}
    </section>
    <section className="access-card"><h2>Invitations</h2>
      {invitations ? <>{!invitations.items.length && <p>No invitations yet.</p>}{invitations.items.map(invite => {
        const unavailable = invite.used || Date.parse(invite.expiresAt) <= Date.now();
        return <div className="access-row" key={invite.id}><div><strong>{invite.email}</strong><p>{roleLabels[invite.role]} · {invite.used ? "Used or revoked" : unavailable ? "Expired" : "Awaiting signup"}</p></div>
          {!unavailable && <button className="button secondary" disabled={busy} onClick={() => setConfirmation({
            label: "Revoke the invitation for " + invite.email + "?", path: "/team/invitations/" + invite.id, method: "DELETE",
          })}>Revoke</button>}</div>;
      })}{pager(invitations, invitePage, setInvitePage)}</> : <p role="status">Loading invitations…</p>}
    </section>
    {confirmation && <Modal title="Confirm access change" busy={busy} onClose={() => setConfirmation(null)}><p>{confirmation.label}</p>
      {error && <p role="alert">{error}</p>}
      <div className="form-actions"><button className="button secondary" disabled={busy} onClick={() => setConfirmation(null)}>Cancel</button>
        <button className="button primary" disabled={busy} onClick={applyAction}>Confirm</button></div></Modal>}
  </div>;
}
