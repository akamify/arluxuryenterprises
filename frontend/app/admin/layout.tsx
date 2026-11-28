import "./admin.css";
import AdminShell from "./components/AdminShell";

export const metadata = {
  title: "Admin",
  description: "AR CLEAN store administration",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminShell>{children}</AdminShell>
  );
}
