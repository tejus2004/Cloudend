"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Cloud, Info, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { authClient } from "@/lib/auth-client";
import { trpc } from "@/utils/trpc";

const AWS_REGIONS = [
  { value: "us-east-1", label: "US East (N. Virginia)" },
  { value: "us-west-2", label: "US West (Oregon)" },
  { value: "eu-west-1", label: "Europe (Ireland)" },
  { value: "eu-central-1", label: "Europe (Frankfurt)" },
  { value: "ap-southeast-1", label: "Asia Pacific (Singapore)" },
  { value: "ap-northeast-1", label: "Asia Pacific (Tokyo)" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accessKeyId, setAccessKeyId] = useState("");
  const [secretAccessKey, setSecretAccessKey] = useState("");
  const [region, setRegion] = useState("us-east-1");

  const { data: session } = authClient.useSession();

  // Get existing credentials using tRPC
  const { data: existingCredentials } = useQuery(
    trpc.aws.getCredentials.queryOptions()
  );

  const saveCredentialsMutation = useMutation(
    trpc.aws.saveCredentials.mutationOptions({
      onSuccess: () => {
        toast.success("AWS credentials saved successfully!");
        router.push("/chat");
      },
      onError: (error: any) => {
        console.error("Error saving credentials:", error);
        toast.error("Failed to save credentials. Please try again.");
      },
    })
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!(accessKeyId && secretAccessKey)) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsSubmitting(true);
    try {
      // Send plain credentials to server - they will be encrypted server-side
      await saveCredentialsMutation.mutateAsync({
        accessKeyId: accessKeyId.trim(),
        secretAccessKey: secretAccessKey.trim(),
        region,
      });
    } catch (error) {
      // Error handling is done in the mutation's onError callback
      console.error("Failed to save credentials:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    router.push("/chat");
  };

  if (!session) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <Loader2 className="size-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center">
            <Cloud className="size-12 text-blue-500" />
          </div>
          <CardTitle className="text-2xl">Connect Your AWS Account</CardTitle>
          <CardDescription>
            {existingCredentials
              ? "Update your AWS credentials to manage infrastructure"
              : "Set up your AWS credentials to start deploying infrastructure"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="flex gap-3 rounded-lg bg-blue-50 p-4 dark:bg-blue-950/30">
              <Info className="mt-0.5 size-5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div className="text-blue-900 text-sm dark:text-blue-100">
                <p className="mb-1 font-medium">How to get AWS credentials:</p>
                <ol className="list-inside list-decimal space-y-1 text-blue-800 dark:text-blue-200">
                  <li>Go to AWS Console → IAM</li>
                  <li>Create a new IAM user or use existing</li>
                  <li>Attach appropriate permissions</li>
                  <li>Generate access keys</li>
                </ol>
                <p className="mt-2 text-blue-700 text-xs dark:text-blue-300">
                  ⚠️ Your credentials are encrypted and stored securely
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="accessKeyId">AWS Access Key ID</Label>
                <Input
                  className="font-mono text-sm"
                  id="accessKeyId"
                  onChange={(e) => setAccessKeyId(e.target.value)}
                  placeholder="AKIAIOSFODNN7EXAMPLE"
                  required
                  type="text"
                  value={accessKeyId}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="secretAccessKey">AWS Secret Access Key</Label>
                <Input
                  className="font-mono text-sm"
                  id="secretAccessKey"
                  onChange={(e) => setSecretAccessKey(e.target.value)}
                  placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                  required
                  type="password"
                  value={secretAccessKey}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="region">Default AWS Region</Label>
                <Select onValueChange={setRegion} value={region}>
                  <SelectTrigger id="region">
                    <SelectValue placeholder="Select a region" />
                  </SelectTrigger>
                  <SelectContent>
                    {AWS_REGIONS.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                className="flex-1"
                disabled={isSubmitting}
                onClick={handleSkip}
                type="button"
                variant="outline"
              >
                Skip for now
              </Button>
              <Button className="flex-1" disabled={isSubmitting} type="submit">
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Credentials"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
