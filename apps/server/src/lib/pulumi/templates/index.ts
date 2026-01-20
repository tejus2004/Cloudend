// Pulumi Templates Index

export * from "./ec2";
export * from "./rds";
export * from "./s3";
export * from "./vpc";

export type ResourceType = "s3" | "ec2" | "vpc" | "rds" | "lambda" | "dynamodb";

export interface GenerateCodeParams {
  resourceType: ResourceType;
  resourceName: string;
  requirements: string;
  config?: Record<string, unknown>;
}

export interface GeneratedCode {
  code: string;
  description: string;
  estimatedCost: number;
}

// Enhanced cost estimation functions
export function estimateS3CostEnhanced(config?: {
  storage?: number; // GB
  requests?: number;
  dataTransfer?: number; // GB
}): number {
  const storageGb = config?.storage || 10;
  const requests = config?.requests || 1000;
  const dataTransfer = config?.dataTransfer || 1;

  // Standard storage: $0.023 per GB
  const storageCost = storageGb * 0.023;

  // GET requests: $0.0004 per 1000 requests
  // PUT requests: $0.005 per 1000 requests (assuming 20% are PUTs)
  const requestCost = (requests * 0.8 * 0.0004 + requests * 0.2 * 0.005) / 1000;

  // Data transfer out: $0.09 per GB (first 10TB)
  const transferCost = dataTransfer * 0.09;

  return Number((storageCost + requestCost + transferCost).toFixed(2));
}

export function estimateEC2CostEnhanced(
  instanceType: string,
  config?: {
    hours?: number;
    storageGb?: number;
    dataTransferGb?: number;
  }
): number {
  const hours = config?.hours || 730; // Full month
  const storageGb = config?.storageGb || 30;
  const dataTransferGb = config?.dataTransferGb || 10;

  // Hourly costs for different instance types (us-east-1 on-demand pricing)
  const hourlyCosts: Record<string, number> = {
    "t3.micro": 0.0104,
    "t3.small": 0.0208,
    "t3.medium": 0.0416,
    "t3.large": 0.0832,
    "t3.xlarge": 0.1664,
    "t3.2xlarge": 0.3328,
    "t2.micro": 0.0116,
    "t2.small": 0.023,
    "t2.medium": 0.0464,
    "t2.large": 0.0928,
    "m5.large": 0.096,
    "m5.xlarge": 0.192,
    "m5.2xlarge": 0.384,
    "c5.large": 0.085,
    "c5.xlarge": 0.17,
    "c5.2xlarge": 0.34,
    "r5.large": 0.126,
    "r5.xlarge": 0.252,
    "r5.2xlarge": 0.504,
  };

  const hourlyRate = hourlyCosts[instanceType] || 0.0104;
  const instanceCost = hours * hourlyRate;

  // EBS gp3 storage: $0.08 per GB-month
  const storageCost = storageGb * 0.08;

  // Data transfer out: $0.09 per GB (first 10TB)
  const transferCost = dataTransferGb * 0.09;

  return Number((instanceCost + storageCost + transferCost).toFixed(2));
}

export function estimateRDSCostEnhanced(
  instanceClass: string,
  storage: number,
  config?: {
    multiAz?: boolean;
    iops?: number;
    backupStorage?: number;
  }
): number {
  // Hourly costs for RDS instances (postgres, us-east-1)
  const hourlyCosts: Record<string, number> = {
    "db.t3.micro": 0.017,
    "db.t3.small": 0.034,
    "db.t3.medium": 0.068,
    "db.t3.large": 0.136,
    "db.t4g.micro": 0.0146,
    "db.t4g.small": 0.0292,
    "db.t4g.medium": 0.0584,
    "db.t4g.large": 0.1168,
    "db.m5.large": 0.171,
    "db.m5.xlarge": 0.342,
    "db.m5.2xlarge": 0.684,
    "db.r5.large": 0.24,
    "db.r5.xlarge": 0.48,
    "db.r5.2xlarge": 0.96,
  };

  const hourlyRate = hourlyCosts[instanceClass] || 0.017;
  let instanceCost = 730 * hourlyRate;

  // Multi-AZ doubles the instance cost
  if (config?.multiAz) {
    instanceCost *= 2;
  }

  // gp3 storage: $0.115 per GB-month
  const storageCost = storage * 0.115;

  // Provisioned IOPS cost (if applicable): $0.10 per IOPS-month
  const iopsCost = config?.iops ? config.iops * 0.1 : 0;

  // Backup storage (beyond free tier): $0.095 per GB-month
  const backupCost = config?.backupStorage
    ? Math.max(0, config.backupStorage - storage) * 0.095
    : 0;

  return Number(
    (instanceCost + storageCost + iopsCost + backupCost).toFixed(2)
  );
}
