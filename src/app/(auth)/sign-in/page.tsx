import { redirect } from "next/navigation";

import { SignInCard } from "@/features/auth/components/sign-in-card";

import { auth } from "@/auth";
import { Suspense } from "react";

const SignInPage = async () => {
  const session = await auth();

  if (session) {
    redirect("/");
  }

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SignInCard />
    </Suspense>
  );
};

export default SignInPage;
