"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FaGoogle } from "react-icons/fa";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { authClient } from "@/lib/auth-client";
import { trpc } from "@/utils/trpc";

export default function LoginPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  // Get AWS credentials using tRPC
  const { data: awsCredentials } = useQuery(
    trpc.aws.getCredentials.queryOptions()
  );

  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [signUpName, setSignUpName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");

  useEffect(() => {
    if (session?.user) {
      // Check if user has AWS credentials
      if (awsCredentials === undefined) return; // Still loading

      if (awsCredentials) {
        router.push("/chat");
      } else {
        router.push("/onboarding");
      }
    }
  }, [session?.user, awsCredentials]);

  const handleGoogleSignIn = async () => {
    try {
      await authClient.signIn.social(
        {
          provider: "google",
        },
        {
          onRequest: () => {
            setIsSigningIn(true);
          },
          onSuccess: () => {
            setIsSigningIn(false);
            // Let the useEffect handle redirection based on credentials
          },
          onError: (ctx) => {
            setIsSigningIn(false);
            toast.error(ctx.error.message || "Failed to sign in with Google");
          },
        }
      );
    } catch (error) {
      console.error("Google sign in error", error);
      setIsSigningIn(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSigningIn(true);

    await authClient.signIn.email(
      {
        email: signInEmail,
        password: signInPassword,
      },
      {
        onRequest: () => {
          toast.info("Signing in...");
        },
        onSuccess: () => {
          toast.success("Signed in successfully!");
          // Let the useEffect handle redirection based on credentials
        },
        onError: (ctx) => {
          toast.error(ctx.error.message ?? "Failed to sign in");
          setIsSigningIn(false);
        },
      }
    );
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSigningIn(true);

    await authClient.signUp.email(
      {
        email: signUpEmail,
        password: signUpPassword,
        name: signUpName,
      },
      {
        onRequest: () => {
          toast.info("Creating account...");
        },
        onSuccess: () => {
          toast.success("Account created successfully!");
          // Let the useEffect handle redirection based on credentials
        },
        onError: (ctx) => {
          toast.error(ctx.error.message ?? "Failed to create account");
          setIsSigningIn(false);
        },
      }
    );
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="font-semibold text-2xl">
            Welcome to AWS Infrastructure Manager
          </CardTitle>
          <CardDescription>
            Sign in to manage your AWS infrastructure or create a new account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex justify-center">
            <Button
              className="w-full"
              disabled={isSigningIn}
              onClick={handleGoogleSignIn}
              variant="outline"
            >
              {isSigningIn ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <FaGoogle className="mr-2 size-4" />
                  Continue with Google
                </>
              )}
            </Button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                Or continue with email
              </span>
            </div>
          </div>

          <Tabs className="w-full" defaultValue="signin">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent className="space-y-4" value="signin">
              <form className="space-y-4" onSubmit={handleEmailSignIn}>
                <div className="space-y-2">
                  <Label htmlFor="signin-email">Email</Label>
                  <Input
                    id="signin-email"
                    onChange={(e) => setSignInEmail(e.target.value)}
                    placeholder="m@example.com"
                    required
                    type="email"
                    value={signInEmail}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password">Password</Label>
                  <Input
                    id="signin-password"
                    onChange={(e) => setSignInPassword(e.target.value)}
                    required
                    type="password"
                    value={signInPassword}
                  />
                </div>
                <Button className="w-full" disabled={isSigningIn} type="submit">
                  {isSigningIn ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    "Sign In"
                  )}
                </Button>
              </form>
            </TabsContent>

            <TabsContent className="space-y-4" value="signup">
              <form className="space-y-4" onSubmit={handleEmailSignUp}>
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Name</Label>
                  <Input
                    id="signup-name"
                    onChange={(e) => setSignUpName(e.target.value)}
                    placeholder="John Doe"
                    required
                    type="text"
                    value={signUpName}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="m@example.com"
                    required
                    type="email"
                    value={signUpEmail}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <Input
                    id="signup-password"
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    required
                    type="password"
                    value={signUpPassword}
                  />
                </div>
                <Button className="w-full" disabled={isSigningIn} type="submit">
                  {isSigningIn ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
