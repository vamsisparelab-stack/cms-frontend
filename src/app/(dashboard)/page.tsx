import AdminWorkspace from "@/components/admin/AdminWorkspace";
export const metadata = {
  title: "SpareLab Admin",
  robots: { index: false, follow: false },
};
export default function Home() {
  return <AdminWorkspace demo={false} />;
}
