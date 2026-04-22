import { z } from "zod";
import { CredentialsSignin } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import type { NextAuthConfig } from "next-auth";
import "next-auth/jwt";

// ────────────────────────────────────────────────────────────────
// Zod Schema for Credentials
// ────────────────────────────────────────────────────────────────
const CredentialsSchema = z.object({
  username: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// ────────────────────────────────────────────────────────────────
// Extend NextAuth JWT & Session types
// ────────────────────────────────────────────────────────────────
declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    accessToken?: string;
  }
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
    };
    accessToken: string;
  }

  interface User {
    _id: string;
    email?: string | null | undefined;
    name?: string | null | undefined;
    isGoogleSignUp?: boolean;
    role?: string;
    accessToken?: string;
  }
}

// ────────────────────────────────────────────────────────────────
// API Response Type (from your backend)
// ────────────────────────────────────────────────────────────────
type ApiResponse = {
  status: string;
  message: string;
  data: {
    user: {
      _id: string;
      email: string;
      name?: string;
      isGoogleSignUp?: boolean;
      role?: string;
      status?: string;
      createdAt?: string;
      updatedAt?: string;
      confirmationToken?: string;
      confirmationTokenExpires?: string;
    };
    accessToken: string;
  };
};


// Create a custom error class
class CustomAuthError extends CredentialsSignin {
  constructor(message: string) {
    super(message);
    this.code = message; // this becomes the `code` query param
  }
}

// ────────────────────────────────────────────────────────────────
// NextAuth Configuration
// ────────────────────────────────────────────────────────────────
export default {
  providers: [
    // ── Credentials Provider ─────────────────────────────────────
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials): Promise<any> {
        const parsed = CredentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { username, password } = parsed.data;

        try {
          const apiResponse = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}api/v1/users/sign-in`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: username, password }),
            }
          );

          if (!apiResponse.ok) {
            console.error(`[Auth] Login failed: ${apiResponse.status}`);
            const response = await apiResponse.json().catch(() => null);
            throw new CustomAuthError(response?.message ?? "Login failed");
          }

          const data: ApiResponse = await apiResponse.json();

          if (data.message === "Successfully logged in") {
            return {
              id: data.data.user._id,
              email: data.data.user.email,
              name: data.data.user.name,
              accessToken: data.data.accessToken,
            };
          }

          console.error("[Auth] Login failed:", data.message);
          throw new CustomAuthError(data.message ?? "Login failed");
        } catch (error: any) {
          console.error("[Auth] Fetch error:", error);
          throw new CustomAuthError(error?.code ?? "Something went wrong");
        }
      },
    }),

    // ── Google Provider ─────────────────────────────────────────
    GoogleProvider({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
  ],

  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  callbacks: {
    async jwt({ token, user, account }) {
      // ── 1. On initial sign-in ────────────────────────────
      if (user) {
        token.id = user.id;
        token.accessToken = user?.accessToken;
      }

      // ── 2. Google OAuth: Sync user with backend ──────────
      if (account?.provider === "google") {
        const idToken = account.id_token; // ✅ Correct key (was access_token)
        if (!idToken) {
          console.warn("[Auth] Missing Google ID token");
          return token;
        }

        const apiResponse = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}api/v1/users/google-signup`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken, provider: "google" }),
          }
        );

        if (apiResponse.ok) {
          const data: ApiResponse = await apiResponse.json();
          token.id = data.data.user._id;
          token.accessToken = data.data.accessToken;
        } else {
          console.error("[Auth] Google sync failed:", apiResponse.statusText);
        }
      }

      return token;
    },

    // ── 3. Session: Attach token data to session ────────────
    async session({ session, token }) {
      if (token.id) session.user.id = token.id as string;
      if (token.accessToken) session.accessToken = token.accessToken as string;
      return session;
    },
  },
  trustHost: true,
  secret: process.env.NEXTAUTH_SECRET,
} satisfies NextAuthConfig;
