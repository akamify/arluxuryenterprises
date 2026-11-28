"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Check, Circle, Eye, EyeOff, KeyRound, LogOut, ShieldCheck } from "lucide-react";
import AdminPageHeader from "../components/AdminPageHeader";
import AdminNotice from "../components/AdminNotice";
import { useAdmin } from "../components/AdminContext";
import { adminApi } from "../lib/adminApi";

export default function ChangePasswordPage() {
  const router = useRouter();
  const admin = useAdmin();
  const newPasswordInput = useRef<HTMLInputElement>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState({ current: false, next: false, confirm: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const requirements = [
    { label: "At least 12 characters", met: newPassword.length >= 12 },
    { label: "Uppercase and lowercase letters", met: /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword) },
    { label: "At least one number", met: /\d/.test(newPassword) },
    { label: "At least one symbol", met: /[^A-Za-z0-9]/.test(newPassword) },
  ];
  const matches = confirmation.length > 0 && confirmation === newPassword;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!requirements.every(item => item.met)) {
      setError("Choose a password that meets all four requirements.");
      newPasswordInput.current?.focus();
      return;
    }
    if (!matches) {
      setError("The new passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await adminApi.post("/auth/change-password", { currentPassword, newPassword }, { redirectOnUnauthorized: false });
      router.replace("/admin/login");
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update password.");
      setBusy(false);
    }
  }

  return <div className="ar-admin-password-page">
    <AdminPageHeader title="Change password" description="Manage your administrator password and keep your account secure." />
    <section className="ar-admin-password-layout" aria-label="Account security">
      <div className="ar-admin-password-primary">
        <header className="ar-admin-password-heading">
          <span className="ar-admin-password-icon"><KeyRound size={23} aria-hidden="true" /></span>
          <div><span className="ar-admin-eyebrow">ACCOUNT SECURITY</span><h3>Set a new password</h3><p>Use a unique password for your store account.</p></div>
        </header>
        <form onSubmit={submit} className="ar-admin-password-form">
          <fieldset disabled={busy} className="ar-admin-form-fields">
            <div className="ar-admin-password-field">
              <label htmlFor="admin-current-password">Current password</label>
              <div className="ar-admin-password-input">
                <input id="admin-current-password" required type={visible.current ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" spellCheck={false} enterKeyHint="next" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} />
                <button type="button" aria-label={visible.current ? "Hide current password" : "Show current password"} aria-pressed={visible.current} onMouseDown={event => event.preventDefault()} onClick={() => setVisible(value => ({ ...value, current: !value.current }))}>{visible.current ? <EyeOff size={19} /> : <Eye size={19} />}</button>
              </div>
            </div>
            <div className="ar-admin-password-field">
              <label htmlFor="admin-new-password">New password</label>
              <div className="ar-admin-password-input">
                <input ref={newPasswordInput} id="admin-new-password" required minLength={12} type={visible.next ? "text" : "password"} autoComplete="new-password" autoCapitalize="none" spellCheck={false} enterKeyHint="next" aria-describedby="admin-password-format admin-password-requirements" value={newPassword} onChange={event => setNewPassword(event.target.value)} />
                <button type="button" aria-label={visible.next ? "Hide new password" : "Show new password"} aria-pressed={visible.next} onMouseDown={event => event.preventDefault()} onClick={() => setVisible(value => ({ ...value, next: !value.next }))}>{visible.next ? <EyeOff size={19} /> : <Eye size={19} />}</button>
              </div>
              <small id="admin-password-format">Use 12+ characters with upper/lower case, a number and a symbol.</small>
            </div>
            <div className="ar-admin-password-field">
              <label htmlFor="admin-confirm-password">Confirm new password</label>
              <div className="ar-admin-password-input">
                <input id="admin-confirm-password" required type={visible.confirm ? "text" : "password"} autoComplete="new-password" autoCapitalize="none" spellCheck={false} enterKeyHint="done" aria-describedby="admin-password-match" value={confirmation} onChange={event => setConfirmation(event.target.value)} />
                <button type="button" aria-label={visible.confirm ? "Hide confirmation password" : "Show confirmation password"} aria-pressed={visible.confirm} onMouseDown={event => event.preventDefault()} onClick={() => setVisible(value => ({ ...value, confirm: !value.confirm }))}>{visible.confirm ? <EyeOff size={19} /> : <Eye size={19} />}</button>
              </div>
              <small id="admin-password-match" className={matches ? "is-matched" : ""} aria-live="polite">{confirmation ? matches ? "Passwords match." : "Enter the same new password in both fields." : "Re-enter your new password to confirm."}</small>
            </div>
          </fieldset>
          {error && <AdminNotice error>{error}</AdminNotice>}
          <div className="ar-admin-password-actions"><button className="ar-admin-btn" disabled={busy}><ShieldCheck size={17} aria-hidden="true" />{busy ? "Updating..." : "Update password"}</button><span>You will sign in again after saving.</span></div>
        </form>
      </div>
      <aside className="ar-admin-password-help" aria-label="Password guidance">
        <div className="ar-admin-password-account"><span className="ar-admin-avatar">{(admin?.name || admin?.email || "A")[0].toUpperCase()}</span><div><strong>{admin?.name || "Administrator"}</strong><p>{admin?.email || "Your administrator account"}</p><span>{admin?.role.replaceAll("_", " ").toLowerCase()}</span></div></div>
        <div id="admin-password-requirements"><h3>Password requirements</h3><p>A strong password includes all of the following.</p><ul>{requirements.map(item => <li key={item.label} className={item.met ? "is-complete" : ""}>{item.met ? <Check size={17} aria-hidden="true" /> : <Circle size={15} aria-hidden="true" />}<span>{item.label}<span className="sr-only">{item.met ? ": met" : ": not met"}</span></span></li>)}</ul></div>
        <div className="ar-admin-password-session"><LogOut size={19} aria-hidden="true" /><div><h4>What happens after saving?</h4><p>Your existing administrator sessions will end. Sign in again using your new password.</p></div></div>
      </aside>
    </section>
  </div>;
}
