"use client";

import { DollarSign } from "lucide-react";
import type React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface CostEstimateProps {
  estimatedCost: number;
  resourceName?: string;
  resourceType?: string;
}

export const CostEstimate: React.FC<CostEstimateProps> = ({
  estimatedCost,
  resourceName,
  resourceType,
}) => (
  <Card className="my-4">
    <CardHeader>
      <div className="flex items-center gap-2">
        <DollarSign className="size-5 text-green-600 dark:text-green-400" />
        <CardTitle className="text-base">Cost Estimate</CardTitle>
      </div>
      <CardDescription>
        Estimated monthly cost for {resourceName || "this infrastructure"}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <div className="flex items-baseline gap-2">
        <span className="font-bold text-3xl text-foreground">
          ${estimatedCost.toFixed(2)}
        </span>
        <span className="text-muted-foreground text-sm">/month</span>
      </div>
      {resourceType && (
        <p className="mt-2 text-muted-foreground text-xs">
          Resource type: <span className="font-medium">{resourceType}</span>
        </p>
      )}
      <p className="mt-2 text-muted-foreground text-xs">
        * Estimate based on AWS pricing. Actual costs may vary based on usage.
      </p>
    </CardContent>
  </Card>
);
