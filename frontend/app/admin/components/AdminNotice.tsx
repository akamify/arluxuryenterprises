import { CheckCircle2, CircleAlert } from "lucide-react";

export default function AdminNotice({ children, error = false }: { children: React.ReactNode; error?: boolean }) {
  return <div className={`ar-admin-notice ${error ? "is-error" : ""}`} role={error ? "alert" : "status"}>{error ? <CircleAlert size={18} /> : <CheckCircle2 size={18} />}<span>{children}</span></div>;
}
