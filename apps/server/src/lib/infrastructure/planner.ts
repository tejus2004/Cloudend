import {
  estimateEC2CostEnhanced,
  estimateRDSCostEnhanced,
  estimateS3CostEnhanced,
  estimateVPCCost,
  generateEC2InstanceCodeEnhanced,
  generateRDSCodeEnhanced,
  generateS3BucketCodeEnhanced,
  generateVPCCode,
  getVPCDescription,
} from "../pulumi/templates";
import type {
  EC2InstanceConfigOptions,
  RDSConfigOptions,
  S3BucketConfigOptions,
} from "./config-schemas";

export const SUPPORTED_RESOURCE_TYPES = ["s3", "ec2", "rds", "vpc"] as const;

export type InfrastructureResourceType =
  (typeof SUPPORTED_RESOURCE_TYPES)[number];

export interface InfrastructurePlanInput {
  resourceType: InfrastructureResourceType;
  resourceName: string;
  config?: Record<string, unknown>;
  useEnhanced?: boolean; // Flag to use enhanced configuration
}

export interface InfrastructurePlan {
  code: string;
  description: string;
  estimatedCost: number;
}
export function buildEnhancedInfrastructurePlan({
  resourceType,
  resourceName,
  config = {},
}: InfrastructurePlanInput): InfrastructurePlan {
  switch (resourceType) {
    case "s3": {
      const s3Config: S3BucketConfigOptions = {
        bucketName: resourceName,
        ...(config as Partial<S3BucketConfigOptions>),
      };

      // Generate description based on config
      const features: string[] = [];
      if (s3Config.versioning?.enabled) features.push("versioning");
      if (s3Config.encryption?.enabled) {
        features.push(
          `${s3Config.encryption.sseAlgorithm || "AES256"} encryption`
        );
      }
      if (s3Config.publicAccess) {
        features.push("public access controls");
      }
      if (s3Config.lifecycleRules && s3Config.lifecycleRules.length > 0) {
        features.push(`${s3Config.lifecycleRules.length} lifecycle rules`);
      }
      if (s3Config.corsRules && s3Config.corsRules.length > 0) {
        features.push("CORS configuration");
      }
      if (s3Config.website?.enabled) {
        features.push("static website hosting");
      }

      const description = `S3 bucket "${resourceName}" with ${features.length > 0 ? features.join(", ") : "default configuration"}`;

      return {
        code: generateS3BucketCodeEnhanced(s3Config),
        description,
        estimatedCost: estimateS3CostEnhanced(),
      };
    }

    case "ec2": {
      const ec2Config: EC2InstanceConfigOptions = {
        instanceName: resourceName,
        instanceType: (config.instanceType as EC2InstanceConfigOptions["instanceType"]) || "t3.micro",
        ...(config as Partial<EC2InstanceConfigOptions>),
      };

      const features: string[] = [ec2Config.instanceType];
      if (ec2Config.ami?.type) features.push(ec2Config.ami.type);
      if (ec2Config.rootVolume) {
        features.push(
          `${ec2Config.rootVolume.size}GB ${ec2Config.rootVolume.volumeType} storage`
        );
      }
      if (ec2Config.monitoring?.detailedMonitoring)
        features.push("detailed monitoring");
      if (ec2Config.iamRole) features.push("IAM role attached");

      const description = `EC2 instance "${resourceName}" (${features.join(", ")})`;

      return {
        code: generateEC2InstanceCodeEnhanced(ec2Config),
        description,
        estimatedCost: estimateEC2CostEnhanced(ec2Config.instanceType, {
          storageGb: ec2Config.rootVolume?.size,
        }),
      };
    }

    case "rds": {
      const rdsConfig: RDSConfigOptions = {
        dbName: resourceName,
        engine: (config.engine as RDSConfigOptions["engine"]) || "postgres",
        instanceClass: (config.instanceClass as RDSConfigOptions["instanceClass"]) || "db.t3.micro",
        ...(config as Partial<RDSConfigOptions>),
      };

      const features: string[] = [
        rdsConfig.engine,
        rdsConfig.instanceClass,
        `${rdsConfig.storage?.allocatedStorage || 20}GB storage`,
      ];
      if (rdsConfig.multiAz) features.push("Multi-AZ");
      if (rdsConfig.performance?.performanceInsightsEnabled)
        features.push("Performance Insights");
      if (rdsConfig.performance?.enhancedMonitoring)
        features.push("Enhanced Monitoring");
      if (rdsConfig.storage?.storageEncrypted) features.push("encrypted");

      const description = `RDS database "${resourceName}" (${features.join(", ")})`;

      return {
        code: generateRDSCodeEnhanced(rdsConfig),
        description,
        estimatedCost: estimateRDSCostEnhanced(
          rdsConfig.instanceClass,
          rdsConfig.storage?.allocatedStorage || 20,
          {
            multiAz: rdsConfig.multiAz,
            iops: rdsConfig.storage?.iops,
          }
        ),
      };
    }

    case "vpc": {
      // VPC still uses legacy implementation for now
      const vpcConfig = {
        vpcName: resourceName,
        cidrBlock: (config.cidrBlock as string) || "10.0.0.0/16",
        enableDnsHostnames: config.enableDnsHostnames !== false,
        enableDnsSupport: config.enableDnsSupport !== false,
        publicSubnets: config.publicSubnets !== false,
        privateSubnets: config.privateSubnets !== false,
      };

      return {
        code: generateVPCCode(vpcConfig),
        description: getVPCDescription(vpcConfig),
        estimatedCost: estimateVPCCost(vpcConfig),
      };
    }

    default:
      throw new Error(`Resource type ${resourceType} not yet implemented`);
  }
}

// Helper function to get a descriptive summary of config options
export function getConfigurationSummary(
  resourceType: InfrastructureResourceType,
  config: Record<string, unknown>
): string {
  switch (resourceType) {
    case "s3":
      return `Bucket configuration: ${JSON.stringify(config, null, 2)}`;
    case "ec2":
      return `EC2 configuration: Instance type ${config.instanceType || "t3.micro"}, OS ${config.ami || "Amazon Linux 2023"}`;
    case "rds":
      return `RDS configuration: ${config.engine || "postgres"} engine, ${config.instanceClass || "db.t3.micro"} instance`;
    case "vpc":
      return `VPC configuration: ${config.cidrBlock || "10.0.0.0/16"} CIDR block`;
    default:
      return "Default configuration";
  }
}
