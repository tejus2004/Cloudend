"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { authClient } from "@/lib/auth-client";
import { trpc } from "@/utils/trpc";

const AuthGate = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = authClient.useSession();

  // Get AWS credentials using tRPC
  const { data: awsCredentials, isLoading: credentialsLoading } = useQuery(
    trpc.aws.getCredentials.queryOptions()
  );

  useEffect(() => {
    if (sessionLoading || credentialsLoading) return;

    if (!session?.user) {
      // User not authenticated, redirect to login
      router.replace("/login");
      return;
    }

    if (!awsCredentials) {
      // User authenticated but no AWS credentials, redirect to onboarding
      router.replace("/onboarding");
      return;
    }

    // User is fully authenticated and has AWS credentials
  }, [session, awsCredentials, sessionLoading, credentialsLoading, router]);

  // Show loading while checking authentication
  if (sessionLoading || credentialsLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center overflow-hidden">
        <div className="text-center">
          <Loader2 className="mx-auto mb-2 h-8 w-8 animate-spin rounded-full border-primary border-b-2" />
          <p className="text-muted-foreground">Authenticating...</p>
        </div>
      </div>
    );
  }

  // If user is not authenticated or doesn't have AWS credentials, they would have been redirected
  // So if we reach here, they are fully authenticated
  return <>{children}</>;
};

export default AuthGate;
