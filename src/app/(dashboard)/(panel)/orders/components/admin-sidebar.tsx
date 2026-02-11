"use client";

import {
  LayoutDashboard,
  Settings,
  LogOut,
  Package,
  Heart,
  MessageSquare,
  MapPin,
  CreditCard,
  Wallet,
  CircleDollarSign,
  HandCoins,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSession, signOut } from "next-auth/react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import Image from "next/image";

const buyerNav = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "My Orders",
    href: "/orders",
    icon: Package, // lucide-react
  },
  // {
  //   name: "Wishlist",
  //   href: "/wishlist",
  //   icon: Heart,
  // },
  // {
  //   name: "Messages",
  //   href: "/messages",
  //   icon: MessageSquare,
  // },
  // {
  //   name: "Subscription",
  //   href: "/subscription",
  //   icon: HandCoins,
  // },
  // {
  //   name: "Payment Methods",
  //   href: "/payments",
  //   icon: CreditCard,
  // },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-full w-64 border-r bg-background shadow-sm flex flex-col">
      {/* Header / Logo */}
      <Card className="rounded-none border-b shadow-none">
        <CardHeader className="py-4 px-6">
          <div className="flex items-center gap-2">
            <Image src="/icon.png" alt="Logo" width={36} height={36} />
            <CardTitle className="text-xxl font-bold text-primary">
              Panel
            </CardTitle>
          </div>
        </CardHeader>
      </Card>

      {/* Navigation Links */}
      <ScrollArea className="flex-1 mt-2">
        <nav className="flex flex-col space-y-1 px-2">
          {buyerNav.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;

            return (
              <Button
                key={item.name}
                variant={active ? "default" : "ghost"}
                asChild
                className={cn(
                  "justify-start gap-3 px-4 py-2 w-full text-sm font-medium",
                  active && "bg-primary text-primary-foreground"
                )}
              >
                <Link href={item.href}>
                  <Icon className="h-4 w-4" />
                  {item.name}
                </Link>
              </Button>
            );
          })}
        </nav>
      </ScrollArea>

      {/* Logout */}
      <div className="border-t px-4 py-3">
        <Button
          variant="secondary"
          className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
          onClick={() => signOut()}
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </aside>
  );
}
