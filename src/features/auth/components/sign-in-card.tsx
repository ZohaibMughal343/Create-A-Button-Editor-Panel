"use client";

import Cookie from "js-cookie";
import Link from "next/link";
import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";

import { Input } from "@/components/ui/input";
import { Loader } from "@/components/ui/Loader";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardTitle,
  CardHeader,
  CardContent,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { useSubscriptionModal } from "@/features/subscriptions/store/use-subscription-modal";

export const SignInCard = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { isOpen, onClose } = useSubscriptionModal();

  useEffect(() => {
    if (!isOpen) return;
    onClose();
  }, [isOpen, onClose]);

  const params = useSearchParams();
  const errorMessage = params.get("code");

  const onCredentialSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    signIn("credentials", {
      username: email,
      password: password,
    });
  };

  const onProviderSignIn = (provider: "google") => {
    signIn(provider, { callbackUrl: "/" });
  };

  return (
    <Card className="w-full h-full p-8">
      <CardHeader className="px-0 pt-0">
        <CardTitle>Login to continue</CardTitle>
        <CardDescription>
          Use your email or another service to continue
        </CardDescription>
      </CardHeader>
      {!!errorMessage && (
        <div className="bg-destructive/15 p-3 rounded-md flex items-center gap-x-2 text-sm text-destructive mb-6">
          <TriangleAlert className="size-4" />
          {errorMessage ? <p>{errorMessage}</p> : <p>Invalid email or password</p>}
        </div>
      )}
      <CardContent className="space-y-5 px-0 pb-0">
        <form onSubmit={onCredentialSignIn} className="space-y-2.5">
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            type="email"
            required
            disabled={isLoading}
          />
          <Input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            type="password"
            required
            disabled={isLoading}
          />
          <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
            <Loader loading={isLoading} fallback={<span>Loading...</span>} >
              Continue
            </Loader>
          </Button>
        </form>
        <Separator />
        <p className="text-xs text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/sign-up">
            <span className="text-sky-700 hover:underline">Sign up</span>
          </Link>
        </p>
      </CardContent>
      <CardFooter className="flex flex-col px-0 pt-0 mt-4">
        <Button
          variant="outline"
          className="w-full mb-2"
          onClick={() => onProviderSignIn("google")}
        >
          <FcGoogle className="mr-2" />
          Continue with Google
        </Button>
      </CardFooter>
    </Card>
  );
};
