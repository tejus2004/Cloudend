// Infrastructure Configuration Schemas with detailed options
// Based on Pulumi AWS documentation

export interface S3BucketConfigOptions {
  // Basic Configuration
  bucketName: string;

  // Versioning
  versioning?: {
    enabled: boolean;
    mfaDelete?: boolean;
  };

  // Encryption
  encryption?: {
    enabled: boolean;
    sseAlgorithm?: "AES256" | "aws:kms";
    kmsKeyId?: string; // Only if sseAlgorithm is aws:kms
  };

  // Access Control
  acl?:
    | "private"
    | "public-read"
    | "public-read-write"
    | "authenticated-read"
    | "log-delivery-write";
  publicAccess?: {
    blockPublicAcls: boolean;
    blockPublicPolicy: boolean;
    ignorePublicAcls: boolean;
    restrictPublicBuckets: boolean;
  };

  // Lifecycle Rules
  lifecycleRules?: Array<{
    id?: string;
    enabled: boolean;
    prefix?: string;
    transitions?: Array<{
      days: number;
      storageClass:
        | "STANDARD_IA"
        | "INTELLIGENT_TIERING"
        | "GLACIER"
        | "GLACIER_IR"
        | "DEEP_ARCHIVE";
    }>;
    expiration?: {
      days?: number;
      expiredObjectDeleteMarker?: boolean;
    };
  }>;

  // Logging
  logging?: {
    enabled: boolean;
    targetBucket?: string;
    targetPrefix?: string;
  };

  // CORS
  corsRules?: Array<{
    allowedHeaders?: string[];
    allowedMethods: Array<"GET" | "PUT" | "POST" | "DELETE" | "HEAD">;
    allowedOrigins: string[];
    exposeHeaders?: string[];
    maxAgeSeconds?: number;
  }>;

  // Website Hosting
  website?: {
    enabled: boolean;
    indexDocument?: string;
    errorDocument?: string;
  };

  // Tags
  tags?: Record<string, string>;
}

export interface EC2InstanceConfigOptions {
  // Basic Configuration
  instanceName: string;

  // Instance Type (with common options)
  instanceType:
    | "t3.micro"
    | "t3.small"
    | "t3.medium"
    | "t3.large"
    | "t3.xlarge"
    | "t3.2xlarge"
    | "t2.micro"
    | "t2.small"
    | "t2.medium"
    | "t2.large"
    | "m5.large"
    | "m5.xlarge"
    | "m5.2xlarge"
    | "c5.large"
    | "c5.xlarge"
    | "c5.2xlarge"
    | "r5.large"
    | "r5.xlarge"
    | "r5.2xlarge";

  // AMI Configuration
  ami?: {
    type:
      | "amazon-linux-2"
      | "amazon-linux-2023"
      | "ubuntu-22.04"
      | "ubuntu-20.04"
      | "custom";
    customAmiId?: string; // Only if type is custom
  };

  // Storage
  rootVolume?: {
    size: number; // in GB
    volumeType: "gp2" | "gp3" | "io1" | "io2";
    iops?: number; // For io1/io2
    encrypted?: boolean;
  };

  // Networking
  networking?: {
    vpcId?: string;
    subnetId?: string;
    associatePublicIp?: boolean;
    securityGroupRules?: Array<{
      type: "ingress" | "egress";
      protocol: "tcp" | "udp" | "icmp" | "-1";
      fromPort: number;
      toPort: number;
      cidrBlocks?: string[];
      description?: string;
    }>;
  };

  // SSH Key
  keyName?: string;

  // User Data Script
  userData?: string;

  // IAM Role
  iamRole?: {
    name?: string;
    policies?: string[]; // ARNs of policies to attach
  };

  // Monitoring
  monitoring?: {
    detailedMonitoring: boolean;
  };

  // High Availability
  availabilityZone?: string;

  // Tags
  tags?: Record<string, string>;
}

export interface RDSConfigOptions {
  // Basic Configuration
  dbName: string;

  // Engine Configuration
  engine: "postgres" | "mysql" | "mariadb" | "oracle-se2" | "sqlserver-ex";
  engineVersion?: string; // Auto-selected based on engine if not provided

  // Instance Class
  instanceClass:
    | "db.t3.micro"
    | "db.t3.small"
    | "db.t3.medium"
    | "db.t3.large"
    | "db.t4g.micro"
    | "db.t4g.small"
    | "db.t4g.medium"
    | "db.t4g.large"
    | "db.m5.large"
    | "db.m5.xlarge"
    | "db.m5.2xlarge"
    | "db.r5.large"
    | "db.r5.xlarge"
    | "db.r5.2xlarge";

  // Storage Configuration
  storage?: {
    allocatedStorage: number; // in GB
    maxAllocatedStorage?: number; // For autoscaling
    storageType: "gp2" | "gp3" | "io1";
    iops?: number; // For io1
    storageEncrypted: boolean;
    kmsKeyId?: string; // For encryption
  };

  // Database Credentials
  credentials?: {
    username: string;
    passwordLength?: number; // Auto-generated if not provided
  };

  // High Availability
  multiAz?: boolean;

  // Backup Configuration
  backup?: {
    retentionPeriod: number; // days (0-35)
    backupWindow?: string; // "HH:MM-HH:MM" format
    maintenanceWindow?: string; // "ddd:HH:MM-ddd:HH:MM" format
    skipFinalSnapshot?: boolean;
  };

  // Networking
  networking?: {
    vpcId?: string;
    subnetIds?: string[];
    publiclyAccessible?: boolean;
    port?: number;
  };

  // Performance & Monitoring
  performance?: {
    performanceInsightsEnabled: boolean;
    performanceInsightsRetentionPeriod?: number; // days
    enhancedMonitoring?: boolean;
    monitoringInterval?: 0 | 1 | 5 | 10 | 15 | 30 | 60; // seconds
    cloudwatchLogsExports?: string[]; // e.g., ["postgresql", "upgrade"]
  };

  // Parameter Group
  parameterGroup?: {
    family?: string; // e.g., "postgres15"
    parameters?: Array<{
      name: string;
      value: string;
    }>;
  };

  // Deletion Protection
  deletionProtection?: boolean;

  // Tags
  tags?: Record<string, string>;
}

export interface VPCConfigOptions {
  // Basic Configuration
  vpcName: string;

  // CIDR Block
  cidrBlock: string; // e.g., "10.0.0.0/16"

  // DNS Configuration
  enableDnsHostnames?: boolean;
  enableDnsSupport?: boolean;

  // Subnets
  subnets?: {
    public?: Array<{
      cidrBlock: string;
      availabilityZone?: string;
    }>;
    private?: Array<{
      cidrBlock: string;
      availabilityZone?: string;
    }>;
  };

  // NAT Gateway
  natGateway?: {
    enabled: boolean;
    type?: "single" | "per-az"; // Single NAT or one per AZ
  };

  // Internet Gateway
  internetGateway?: boolean;

  // VPN
  vpnGateway?: boolean;

  // Tags
  tags?: Record<string, string>;
}

// Helper type to get config type based on resource type
export type ConfigOptionsForResource<T extends string> = T extends "s3"
  ? S3BucketConfigOptions
  : T extends "ec2"
    ? EC2InstanceConfigOptions
    : T extends "rds"
      ? RDSConfigOptions
      : T extends "vpc"
        ? VPCConfigOptions
        : never;

// Configuration prompts for the agent
export const CONFIGURATION_PROMPTS = {
  s3: {
    versioning:
      "Would you like to enable versioning? (recommended for data protection)",
    encryption: "Would you like to enable encryption at rest?",
    publicAccess:
      "Should this bucket be publicly accessible? (most buckets should be private)",
    lifecycleRules:
      "Would you like to add lifecycle rules to automatically transition old objects to cheaper storage classes?",
    logging: "Would you like to enable access logging?",
    cors: "Do you need to configure CORS for web access?",
  },
  ec2: {
    instanceType:
      "What instance type do you need? (t3.micro is good for testing, larger for production)",
    ami: "Which operating system would you like? (Amazon Linux 2023 is recommended)",
    storage:
      "How much root volume storage do you need? (8GB minimum, 30GB recommended)",
    keyPair: "Do you have an existing SSH key pair to use for access?",
    securityGroup:
      "Which ports should be open? (22 for SSH, 80 for HTTP, 443 for HTTPS)",
    monitoring: "Would you like detailed CloudWatch monitoring?",
  },
  rds: {
    engine: "Which database engine do you prefer? (postgres, mysql, mariadb)",
    instanceClass:
      "What instance size do you need? (db.t3.micro for testing, larger for production)",
    storage: "How much storage do you need? (20GB minimum)",
    multiAz:
      "Do you need high availability with Multi-AZ deployment? (recommended for production)",
    backup: "How many days should we retain backups? (7 days recommended)",
    performanceInsights:
      "Would you like to enable Performance Insights for query analysis?",
    encryption: "Would you like to enable encryption at rest?",
  },
  vpc: {
    cidrBlock:
      "What CIDR block for the VPC? (10.0.0.0/16 gives 65,536 IP addresses)",
    subnets: "How many public and private subnets do you need?",
    natGateway: "Do you need a NAT Gateway for private subnet internet access?",
  },
};

// Default configurations for each resource type
export const DEFAULT_CONFIGS = {
  s3: {
    versioning: { enabled: true },
    encryption: { enabled: true, sseAlgorithm: "AES256" as const },
    publicAccess: {
      blockPublicAcls: true,
      blockPublicPolicy: true,
      ignorePublicAcls: true,
      restrictPublicBuckets: true,
    },
    acl: "private" as const,
  },
  ec2: {
    instanceType: "t3.micro" as const,
    ami: { type: "amazon-linux-2023" as const },
    rootVolume: {
      size: 30,
      volumeType: "gp3" as const,
      encrypted: true,
    },
    monitoring: {
      detailedMonitoring: false,
    },
  },
  rds: {
    engine: "postgres" as const,
    instanceClass: "db.t3.micro" as const,
    storage: {
      allocatedStorage: 20,
      storageType: "gp3" as const,
      storageEncrypted: true,
    },
    multiAz: false,
    backup: {
      retentionPeriod: 7,
      skipFinalSnapshot: true,
    },
    performance: {
      performanceInsightsEnabled: false,
    },
    deletionProtection: false,
  },
  vpc: {
    cidrBlock: "10.0.0.0/16",
    enableDnsHostnames: true,
    enableDnsSupport: true,
    internetGateway: true,
  },
};
