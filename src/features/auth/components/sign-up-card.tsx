"use client";

import Link from "next/link";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { TriangleAlert } from "lucide-react";

import { useSignUp } from "@/features/auth/hooks/use-sign-up";

import { Input } from "@/components/ui/input";
import { Loader } from "@/components/ui/Loader";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useRouter } from "next/navigation";

import {
  Card,
  CardTitle,
  CardHeader,
  CardContent,
  CardDescription,
} from "@/components/ui/card";

export const SignUpCard = () => {
  const mutation = useSignUp();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const onProviderSignUp = (provider: "github" | "google") => {
    signIn(provider, { callbackUrl: "/" });
  };

  const onCredentialSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const Data = {
        name,
        email,
        password,
      };
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/users/sign-up`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(Data),
        }
      );
      const result = await response.json();

      if (result.status === "failed") {
        const errorMessage = result.message || "An unknown error occurred.";
        setError(errorMessage);
        return;
      }

      if (result.status === "success") {
        console.log("Sign up successful, redirecting to login...");
        router.push("/sign-in");
        return; // Stop execution after redirecting
      }

      if (response.status === 400) {
        const errorMessage = "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character";

        setError(errorMessage);
        return; // Stop execution here
      }

    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
    }

    // mutation.mutate(
    //   {
    //     name,
    //     email,
    //     password,
    //   },
    //   {
    //     onSuccess: () => {
    //       signIn("credentials", {
    //         email,
    //         password,
    //         callbackUrl: "/",
    //       });
    //     },
    //   }
    // );
  };

  return (
    <Card className="w-full h-full p-8">
      <CardHeader className="px-0 pt-0">
        <CardTitle>Create an account</CardTitle>
        <CardDescription>
          Use your email or another service to continue
        </CardDescription>
      </CardHeader>
      {!!error && (
        <div className="bg-destructive/15 p-3 rounded-md flex items-center gap-x-2 text-sm text-destructive mb-6">
          <TriangleAlert className="size-4" />
          <p>{error}</p>
        </div>
      )}
      <CardContent className="space-y-5 px-0 pb-0">
        <form onSubmit={onCredentialSignUp} className="space-y-2.5">
          <Input
            disabled={isLoading}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            type="text"
            required
          />
          <Input
            disabled={isLoading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            type="email"
            required
          />
          <Input
            disabled={isLoading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            type="password"
            required
            minLength={3}
            maxLength={20}
          />
          <Button
            disabled={isLoading}
            type="submit"
            className="w-full"
            size="lg"
          >
            <Loader loading={isLoading} fallback={<span>Loading...</span>} >
              Continue
            </Loader>
          </Button>
        </form>
        <Separator />
        <div className="flex flex-col gap-y-2.5">
          {/* <Button
            disabled={mutation.isPending}
            onClick={() => onProviderSignUp("google")}
            variant="outline"
            size="lg"
            className="w-full relative"
          >
            <FcGoogle className="mr-2 size-5 top-2.5 left-2.5 absolute" />
            Continue with Google
          </Button> */}
          {/* <Button
            disabled={mutation.isPending}
            onClick={() => onProviderSignUp("github")}
            variant="outline"
            size="lg"
            className="w-full relative"
          >
            <FaGithub className="mr-2 size-5 top-2.5 left-2.5 absolute" />
            Continue with Github
          </Button> */}
        </div>
        <p className="text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link href="/sign-in">
            <span className="text-sky-700 hover:underline">Sign in</span>
          </Link>
        </p>
      </CardContent>
    </Card >
  );
};
