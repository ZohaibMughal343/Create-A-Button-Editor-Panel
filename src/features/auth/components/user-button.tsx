"use client";

import { useSession, signOut } from "next-auth/react";
import { CreditCard, Loader, LogOut } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
// import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
// import { useBilling } from "@/features/subscriptions/api/use-billing";
import { useRouter } from "next/navigation";

interface UserButtonProps {
  openDropdownOnClick?: boolean;
}

export const UserButton = ({ openDropdownOnClick = true }: UserButtonProps) => {
  const session = useSession();
  const router = useRouter();

  const onClick = () => {
    router.push("/dashboard");
  };

  if (session.status === "loading") {
    return <Loader className="size-4 animate-spin text-muted-foreground" />;
  }

  if (session.status === "unauthenticated" || !session.data) {
    return null;
  }

  const name = session.data?.user?.name!;
  const imageUrl = session.data?.user?.image;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        asChild={!openDropdownOnClick}
        className="outline-none relative"
      >
        <Avatar className="size-10 hover:opcaity-75 transition cursor-pointer">
          <AvatarImage alt={name} src={imageUrl || ""} />
          <AvatarFallback className="bg-primary/50 font-medium text-white flex items-center justify-center">
            {name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      {openDropdownOnClick && (
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuItem onClick={onClick} className="h-10">
            <CreditCard className="size-4 mr-2" />
            Dashboard
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="h-10" onClick={() => signOut()}>
            <LogOut className="size-4 mr-2" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      )}
    </DropdownMenu>
  );
};
