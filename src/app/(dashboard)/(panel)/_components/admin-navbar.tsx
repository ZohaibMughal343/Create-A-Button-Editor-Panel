"use client";

import { UserButton } from "@/features/auth/components/user-button";
import { useSession } from "next-auth/react";

export function AdminNavbar() {
  const session = useSession();
  const name = session.data?.user?.name!;

  return (
    <header className="print:hidden fixed top-0 left-64 right-0 h-16 bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800 shadow-sm flex items-center justify-between px-6 z-10">
      <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
        Dashboard
      </h1>

      <div className="flex items-center gap-3">
        {/* <button className="p-2.5 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors duration-200 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
          <Bell className="h-5 w-5" />
        </button> */}

        <div className="flex items-center gap-3 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors duration-200 rounded-lg px-4 py-2 cursor-pointer">
          <UserButton openDropdownOnClick={false} />
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            {name}
          </span>
        </div>
      </div>
    </header>
  );
}
