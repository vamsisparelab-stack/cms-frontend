import AdminWorkspace from "@/components/admin/AdminWorkspace";
export const metadata = {
  title: "SpareLab Admin",
  robots: { index: false, follow: false },
};
export default function AdminPage() {
  return <AdminWorkspace demo={false} />;
}
