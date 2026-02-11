"use client";

import { Bell, UserCircle } from "lucide-react";

export function AdminNavbar() {
  return (
    <header className="fixed top-0 left-64 right-0 h-16 bg-white dark:bg-neutral-900 border-b shadow-sm flex items-center justify-between px-6 z-10">
      <h1 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
        Dashboard
      </h1>

      <div className="flex items-center gap-4">
        <button className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-neutral-800">
          <Bell className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded-full px-3 py-1 cursor-pointer">
          <UserCircle className="h-6 w-6" />
          <span className="text-sm">Admin</span>
        </div>
      </div>
    </header>
  );
}
