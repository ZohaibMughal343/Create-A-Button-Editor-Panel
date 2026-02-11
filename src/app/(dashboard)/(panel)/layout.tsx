"use client";
import { redirect } from "next/navigation";
import { useSession } from "next-auth/react";

import { AdminSidebar } from "./_components/admin-sidebar";
import { AdminNavbar } from "./_components/admin-navbar";

type Props = {
  children: React.ReactNode;
};

const AdminDashboardLayout = ({ children }: Props) => {
  const session = useSession();
  if (!session?.data?.accessToken) return redirect("/");

  return (
    <div className="h-screen w-full bg-gray-50 dark:bg-neutral-950 text-gray-900 dark:text-gray-100">
      <AdminSidebar />
      <AdminNavbar />
      <main className="size-full pl-64 pt-16 print:pl-0 print:pt-0 print:w-full print:h-screen">
        {children}
      </main>
    </div>
  );
};

export default AdminDashboardLayout;
