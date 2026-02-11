// types/next-auth.d.ts
import NextAuth from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string | null;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: "admin" | "user"; // Add custom fields if needed
    };
    accessToken: string;
  }
}
