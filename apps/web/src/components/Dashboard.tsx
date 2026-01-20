"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Cloud,
  Database,
  DollarSign,
  Globe,
  HardDrive,
  Layers,
  Server,
  TrendingUp,
} from "lucide-react";
import { trpc } from "@/utils/trpc";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Skeleton } from "./ui/skeleton";

const resourceIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  s3: HardDrive,
  ec2: Server,
  rds: Database,
  vpc: Layers,
  lambda: Cloud,
  dynamodb: Database,
  other: Globe,
};

const resourceLabels: Record<string, string> = {
  s3: "S3 Buckets",
  ec2: "EC2 Instances",
  rds: "RDS Databases",
  vpc: "VPC Networks",
  lambda: "Lambda Functions",
  dynamodb: "DynamoDB Tables",
  other: "Other Resources",
};

interface DashboardData {
  totalResources: number;
  totalCost: number;
  resourcesByType: Record<string, any[]>;
  requests: number;
}

function formatDate(ts: string) {
  try {
    const date = new Date(ts);
    return date.toLocaleDateString();
  } catch {
    return "";
  }
}

const Dashboard = () => {
  const { data: dashboardData, isLoading } = useQuery(
    trpc.infrastructure.getDashboardData.queryOptions()
  );

  if (isLoading) {
    return (
      <main className="w-full">
        <section className="px-4 md:px-6">
          <div className="flex items-center justify-between pt-8 pb-4">
            <h1 className="text-pretty font-semibold text-2xl md:text-3xl">
              Infrastructure Dashboard
            </h1>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton className="h-32 w-full rounded-lg" key={i} />
            ))}
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton className="h-64 w-full rounded-lg" key={i} />
            ))}
          </div>
        </section>
      </main>
    );
  }

  if (!dashboardData) {
    return (
      <main className="w-full">
        <section className="px-4 md:px-6">
          <div className="flex items-center justify-between pt-8 pb-4">
            <h1 className="text-pretty font-semibold text-2xl md:text-3xl">
              Infrastructure Dashboard
            </h1>
          </div>
          <div className="rounded-lg border border-dashed p-8 text-center">
            <p className="text-muted-foreground">
              No dashboard data available. Deploy some resources to see your
              infrastructure overview!
            </p>
          </div>
        </section>
      </main>
    );
  }

  const { totalResources, totalCost, resourcesByType, requests } =
    dashboardData;

  return (
    <main className="w-full">
      <section className="px-4 md:px-6">
        <div className="flex items-center justify-between pt-8 pb-4">
          <h1 className="text-pretty font-semibold text-2xl md:text-3xl">
            Infrastructure Dashboard
          </h1>
        </div>
        <p className="pb-4 text-muted-foreground text-sm">
          Overview of all your deployed AWS resources
        </p>
      </section>

      {/* Summary Cards */}
      <section className="px-4 md:px-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="font-medium text-sm">
                Total Resources
              </CardTitle>
              <Layers className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="font-bold text-2xl">{totalResources}</div>
              <p className="text-muted-foreground text-xs">
                Across {requests} deployments
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="font-medium text-sm">
                Monthly Cost
              </CardTitle>
              <DollarSign className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="font-bold text-2xl">${totalCost.toFixed(2)}</div>
              <p className="text-muted-foreground text-xs">
                Estimated monthly cost
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="font-medium text-sm">
                Resource Types
              </CardTitle>
              <TrendingUp className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="font-bold text-2xl">
                {Object.keys(resourcesByType).length}
              </div>
              <p className="text-muted-foreground text-xs">
                Different AWS services
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="font-medium text-sm">Deployments</CardTitle>
              <Cloud className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="font-bold text-2xl">{requests}</div>
              <p className="text-muted-foreground text-xs">
                Infrastructure requests
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Resources by Type */}
      <section className="mt-6 px-4 md:px-6">
        <div className="grid gap-4 md:grid-cols-2">
          {Object.entries(resourcesByType).map(([type, resources]) => {
            const Icon = resourceIcons[type] || resourceIcons.other;
            const label = resourceLabels[type] || `Other ${type} Resources`;

            return (
              <Card key={type}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Icon className="size-5" />
                    {label}
                    <Badge variant="secondary">{resources.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {resources.slice(0, 5).map((resource: any, idx: number) => (
                      <div
                        className="flex items-center justify-between rounded-md border p-3 text-sm"
                        key={idx}
                      >
                        <div className="flex-1">
                          <p className="font-medium">{resource.name}</p>
                          <p className="text-muted-foreground text-xs">
                            Created {formatDate(resource.createdAt)}
                          </p>
                        </div>
                        {resource.estimatedCost && (
                          <Badge className="text-xs" variant="outline">
                            ${resource.estimatedCost.toFixed(2)}/mo
                          </Badge>
                        )}
                      </div>
                    ))}
                    {resources.length > 5 && (
                      <p className="text-center text-muted-foreground text-sm">
                        +{resources.length - 5} more resources
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {totalResources === 0 && (
        <section className="px-4 md:px-6">
          <div className="rounded-lg border border-dashed p-8 text-center">
            <p className="text-muted-foreground">
              No resources deployed yet. Start a chat to create your first AWS
              resource and it will appear here!
            </p>
          </div>
        </section>
      )}
    </main>
  );
};

export default Dashboard;
