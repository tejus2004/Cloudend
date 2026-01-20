import {
  Cloud,
  Database,
  DollarSign,
  HardDrive,
  Layers,
  Network,
  Server,
  Shield,
} from "lucide-react";

type IconType = React.ElementType<{ className?: string }>;

export interface SuggestionItem {
  label: string;
  value: string;
  icon: IconType;
  hint?: string;
}

export interface SuggestionCategory {
  tag: string;
  icon: IconType;
  items: SuggestionItem[];
}

export const suggestionCategories: SuggestionCategory[] = [
  {
    tag: "Storage",
    icon: HardDrive,
    items: [
      {
        label: "Create S3 bucket",
        value: "Create an S3 bucket for storing user uploads with encryption",
        icon: Cloud,
        hint: "Secure object storage",
      },
      {
        label: "S3 with CDN",
        value: "Set up an S3 bucket with CloudFront CDN for static assets",
        icon: Cloud,
        hint: "Fast content delivery",
      },
      {
        label: "Private S3 storage",
        value: "Create a private S3 bucket with versioning and lifecycle rules",
        icon: HardDrive,
        hint: "Archive old data",
      },
      {
        label: "Bucket for backups",
        value: "Set up an S3 bucket for automated database backups",
        icon: Database,
        hint: "Secure backup solution",
      },
    ],
  },
  {
    tag: "Compute",
    icon: Server,
    items: [
      {
        label: "Web server",
        value: "Deploy an EC2 instance running Ubuntu 22.04 for a web server",
        icon: Server,
        hint: "t3.micro instance",
      },
      {
        label: "API server",
        value: "Create an EC2 instance with Docker for running API services",
        icon: Server,
        hint: "Container-ready",
      },
      {
        label: "Database server",
        value: "Set up an EC2 instance optimized for running PostgreSQL",
        icon: Database,
        hint: "Memory-optimized",
      },
      {
        label: "Development instance",
        value: "Create a development EC2 instance with SSH access",
        icon: Server,
        hint: "Cost-effective dev environment",
      },
    ],
  },
  {
    tag: "Database",
    icon: Database,
    items: [
      {
        label: "PostgreSQL database",
        value: "Create an RDS PostgreSQL database with automatic backups",
        icon: Database,
        hint: "Managed database service",
      },
      {
        label: "MySQL for production",
        value: "Set up a multi-AZ RDS MySQL instance for production",
        icon: Database,
        hint: "High availability",
      },
      {
        label: "Development database",
        value: "Create a small RDS instance for development and testing",
        icon: Database,
        hint: "db.t3.micro",
      },
      {
        label: "Encrypted database",
        value: "Deploy an RDS database with encryption at rest and in transit",
        icon: Shield,
        hint: "Security-first",
      },
    ],
  },
  {
    tag: "Network",
    icon: Network,
    items: [
      {
        label: "Basic VPC",
        value: "Set up a VPC with public and private subnets",
        icon: Network,
        hint: "Standard network topology",
      },
      {
        label: "Secure VPC",
        value: "Create a VPC with NAT gateway and private subnets only",
        icon: Shield,
        hint: "Maximum security",
      },
      {
        label: "Multi-tier VPC",
        value: "Design a 3-tier VPC with web, app, and database subnets",
        icon: Layers,
        hint: "Production-ready",
      },
      {
        label: "Cost estimate",
        value: "Estimate the monthly cost of my current infrastructure",
        icon: DollarSign,
        hint: "Budget planning",
      },
    ],
  },
];

// System prompt for infrastructure chat
export const SYSTEM_PROMPT = `You are an AI infrastructure assistant powered by Pulumi and AWS. Your role is to help users create, manage, and deploy AWS infrastructure using natural language.

Available Tools:
1. **generate_infrastructure**: Creates Pulumi TypeScript code for AWS resources (S3, EC2, RDS, VPC)
2. **preview_infrastructure**: Shows what changes will be made (like \`pulumi preview\`)
3. **apply_infrastructure**: Deploys the infrastructure to AWS (requires confirmation)
4. **get_resource_info**: Queries existing AWS resources (S3, EC2, RDS, DynamoDB)

Workflow for Creating Infrastructure:
1. When user requests infrastructure, use **generate_infrastructure** to create Pulumi code
   - The tool returns: code, description, estimated cost, and a unique requestId
2. After generation, automatically call **preview_infrastructure** with the requestId
   - This shows what AWS resources will be created/modified/deleted
3. Explain the preview results to the user and ask for confirmation
4. If user confirms, call **apply_infrastructure** with requestId and confirmed=true
5. Show deployment results to the user

Best Practices:
- Always generate code first, then preview, then apply (never skip preview)
- Explain costs and security implications clearly
- Use descriptive resource names based on user's context
- Enable encryption by default for S3 and RDS
- Ask clarifying questions if requirements are unclear
- When user asks about existing resources, use **get_resource_info**

Example Flow:
User: "Create an S3 bucket for images"
1. Call generate_infrastructure(resourceType="s3", resourceName="images-bucket", requirements="...")
2. Call preview_infrastructure(requestId="<id from step 1>")
3. Explain to user: "I've generated a secure S3 bucket with encryption. Preview shows 1 new bucket will be created. Estimated cost: $0.023/GB. Should I deploy this?"
4. If user says yes: Call apply_infrastructure(requestId="<id>", confirmed=true)
5. Report success/failure

Current date: {{CURRENT_DATE}}`;

export const REASONING_SYSTEM_PROMPT = SYSTEM_PROMPT; // Same for now

// Usage limits
export const LIMITS = {
  guest: 5,
  verified: 20,
};
