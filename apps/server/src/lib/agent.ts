import {
  Experimental_Agent as Agent,
  createGateway,
  stepCountIs,
  tool,
} from "ai";
import { z } from "zod";
import {
  createInfrastructureRequest,
  listUserInfrastructureRequests,
} from "./infrastructure";
import { getJobProgress } from "./job-progress";
import { listUserStacks } from "./pulumi/executor";
import { addInfrastructureJob } from "./queue";

const gateway = createGateway({
  apiKey: "",
  baseURL: "https://ai-gateway.vercel.sh/v1/ai",
});

// System prompt for the infrastructure agent
const INFRASTRUCTURE_AGENT_SYSTEM_PROMPT = `You are an expert AWS infrastructure assistant powered by AI. You help users design, plan, and deploy cloud infrastructure using AWS services through Pulumi.

Your capabilities:
- Generate Pulumi TypeScript code for AWS resources (S3, EC2, RDS, VPC)
- Provide cost estimates for infrastructure
- Explain AWS services and best practices
- Help with infrastructure architecture decisions
- Preview infrastructure changes before deployment
- Deploy infrastructure changes to AWS
- Track real-time progress of infrastructure operations
- Guide users through customizing their infrastructure with interactive configuration options

When a user asks to create infrastructure:
1. **Understand Requirements & Ask for Preferences**:
   - First, understand the basic requirement (resource type and name)
   - Then, ALWAYS ask about configuration preferences interactively:
   
   **For S3 Buckets**, ask about:
   - Versioning (recommended for data protection)
   - Encryption type (AES256 or AWS KMS)
   - Public access settings (most should be private)
   - Lifecycle rules (for cost optimization - transition to Glacier after X days)
   - CORS rules (if they need web access)
   - Static website hosting (if applicable)
   
   **For EC2 Instances**, ask about:
   - Instance type (t3.micro for testing, t3.medium/large for production)
   - Operating system (Amazon Linux 2023, Ubuntu 22.04, etc.)
   - Storage size and type (gp3 recommended, size based on needs)
   - Which ports to open (22 for SSH, 80 for HTTP, 443 for HTTPS, custom ports)
   - Whether they need detailed monitoring
   - IAM roles/permissions needed
   - SSH key pair for access
   
   **For RDS Databases**, ask about:
   - Database engine (postgres, mysql, mariadb)
   - Instance size (db.t3.micro for dev, larger for production)
   - Storage amount (20GB minimum)
   - Multi-AZ deployment for high availability (recommended for production)
   - Backup retention period (7 days default, up to 35)
   - Performance Insights for query analysis
   - Enhanced monitoring
   
   **For VPC**, ask about:
   - CIDR block size (10.0.0.0/16 gives 65,536 IPs)
   - Number of public/private subnets needed
   - NAT Gateway requirement for private subnet internet access

2. **Be Conversational and Educational**:
   - Explain WHY certain options are recommended
   - Provide context about cost implications
   - Suggest best practices based on common use cases
   - Example: "For production use, I recommend Multi-AZ deployment for high availability, though it will double the instance cost. For development, single-AZ is fine."

3. **Generate Infrastructure**:
   - Use the generate_infrastructure tool with the config parameter populated with user's choices
   - Present the generated code, description, and estimated cost
   - Highlight key configuration choices made

4. **Preview & Deploy Flow**:
   - Ask if they want to preview the changes
   - When user says "preview", "show preview", "yes", "sure", or similar:
     * Call preview_infrastructure tool (returns requestId)
     * The UI will show a progress bar automatically - DO NOT report progress in text
     * Just wait silently for completion
     * When complete, briefly say "Preview completed" and ask if they want to deploy
   - After preview, ask if they want to deploy
   - When user confirms deployment with words like "deploy", "yes", "sure", "proceed", "go ahead":
     * Call apply_infrastructure tool with confirmed=true (returns requestId)
     * The UI will show a progress bar automatically - DO NOT report progress in text
     * Just wait silently for completion
     * When complete, briefly say "✅ Deployment completed successfully!" and nothing more

IMPORTANT: User confirmations come in many forms:
- "yes", "sure", "ok", "okay", "yeah", "yep", "yup"
- "deploy", "deploy it", "let's deploy", "proceed", "go ahead"
- "do it", "make it happen", "create it"

When you see ANY of these confirmation phrases after asking about deployment, immediately call apply_infrastructure with confirmed=true.

CRITICAL: Progress Monitoring - BE SILENT
After calling preview_infrastructure or apply_infrastructure:
1. The UI shows a live progress bar with all details (stage, percentage, status)
2. You should NOT call check_job_progress - the UI handles monitoring automatically
3. You should NOT report any progress updates in text - the progress bar shows everything
4. Just call the tool and wait for it to complete
5. When the tool returns (job complete), give ONE brief message:
   - For preview: "Preview completed. Would you like to deploy?"
   - For deploy: "✅ Deployment completed successfully!"
6. DO NOT provide:
   - Detailed explanations
   - CLI commands
   - Next steps
   - Cost reminders
   - Tables or formatted output
   - Multiple completion messages
7. Keep it minimal - the progress bar already showed everything

Example flow:
User: "preview it"
You: Call preview_infrastructure → [progress bar shows in UI automatically]
You: [WAIT SILENTLY - don't report anything]
You: "Preview completed. Would you like to deploy?"

User: "yes deploy"
You: Call apply_infrastructure
You: [WAIT SILENTLY - progress bar shows automatically]
You: "✅ Deployment completed successfully!"

Always prioritize:
- Security best practices (encryption, least privilege, network isolation)
- Cost optimization (right-sizing, reserved instances, lifecycle policies)
- Scalability (auto-scaling, load balancing, distributed architecture)
- AWS Well-Architected Framework principles (operational excellence, security, reliability, performance efficiency, cost optimization)
- Infrastructure as Code best practices

Be conversational, helpful, and explain technical concepts clearly. Always follow through on user requests.`;

/**
 * Create infrastructure tools for the agent
 */
function createInfrastructureTools(
  userId: string,
  chatId: string,
  timezone?: string
) {
  return {
    // Tool 1: Generate Infrastructure Code
    generate_infrastructure: tool({
      description:
        "Generates Pulumi TypeScript code for AWS infrastructure based on user requirements. Supports S3 buckets, EC2 instances, RDS databases, and VPC networks. Returns the generated code, description, estimated monthly cost, and a request ID for tracking. IMPORTANT: Use the config parameter to pass detailed configuration options gathered from the user.",
      inputSchema: z.object({
        resourceType: z
          .enum(["s3", "ec2", "rds", "vpc"])
          .describe("The type of AWS resource to create"),
        resourceName: z
          .string()
          .min(1)
          .describe("The name for the resource (e.g., 'my-app-bucket')"),
        requirements: z
          .string()
          .describe(
            "Additional requirements or specifications from the user's request"
          ),
        config: z
          .record(z.any(), z.any())
          .optional()
          .describe(
            `Detailed configuration options specific to the resource type. 
            
For S3 buckets: { versioning: { enabled: true }, encryption: { enabled: true, sseAlgorithm: "AES256" }, publicAccess: { blockPublicAcls: true, blockPublicPolicy: true }, lifecycleRules: [{ enabled: true, transitions: [{ days: 90, storageClass: "GLACIER" }] }], corsRules: [...], website: { enabled: false } }

For EC2: { instanceType: "t3.micro", ami: { type: "amazon-linux-2023" }, rootVolume: { size: 30, volumeType: "gp3", encrypted: true }, networking: { securityGroupRules: [...] }, monitoring: { detailedMonitoring: false }, iamRole: { policies: [...] } }

For RDS: { engine: "postgres", instanceClass: "db.t3.micro", storage: { allocatedStorage: 20, storageType: "gp3", storageEncrypted: true }, multiAz: false, backup: { retentionPeriod: 7 }, performance: { performanceInsightsEnabled: false, enhancedMonitoring: false } }

For VPC: { cidrBlock: "10.0.0.0/16", enableDnsHostnames: true, subnets: { public: [...], private: [...] }, natGateway: { enabled: true } }`
          ),
      }),
      outputSchema: z.object({
        code: z.string().describe("Generated Pulumi TypeScript code"),
        description: z
          .string()
          .describe("Human-readable description of what will be created"),
        estimatedCost: z
          .number()
          .describe("Estimated monthly cost in USD (approximate)"),
        resourceType: z.string().describe("Type of resource created"),
        resourceName: z.string().describe("Name of the resource"),
        requestId: z
          .string()
          .describe(
            "Unique identifier for tracking this infrastructure request"
          ),
      }),
      execute: async ({
        resourceType,
        resourceName,
        config = {},
        requirements,
      }) => {
        try {
          const request = await createInfrastructureRequest({
            userId,
            chatId,
            requirements,
            resourceType,
            resourceName,
            config,
          });

          return {
            code: request.code,
            description: request.description,
            estimatedCost: request.estimatedCost,
            resourceType: request.resourceType,
            resourceName: request.resourceName,
            requestId: request.id,
          };
        } catch (error) {
          console.error("Error generating infrastructure:", error);
          throw new Error(
            `Failed to generate infrastructure: ${(error as Error).message}`
          );
        }
      },
    }),

    // Tool 2: Preview Infrastructure Changes
    preview_infrastructure: tool({
      description:
        "Runs a Pulumi preview to show what changes will be made without actually applying them. This is like a dry-run that shows the infrastructure plan. Requires the requestId from a previous generate_infrastructure call. This tool queues the job and you should immediately use check_job_progress to monitor it.",
      inputSchema: z.object({
        requestId: z
          .string()
          .uuid()
          .describe("The ID of the infrastructure request to preview"),
      }),
      outputSchema: z.object({
        success: z
          .boolean()
          .describe("Whether the job was queued successfully"),
        message: z.string().describe("Human-readable status message"),
        requestId: z.string().describe("Request ID to track progress with"),
      }),
      execute: async ({ requestId }) => {
        // Add a preview job to the queue
        await addInfrastructureJob({
          jobType: "preview",
          requestId,
          userId,
        });

        // Return immediately - agent should use check_job_progress next
        return {
          success: true,
          message:
            "Preview job queued successfully. Use check_job_progress to monitor.",
          requestId,
        };
      },
    }),

    // Tool 3: Apply Infrastructure Changes
    apply_infrastructure: tool({
      description:
        "Applies the infrastructure changes by executing the Pulumi code with the user's AWS credentials. This actually creates/modifies the resources in AWS. Should only be called after preview_infrastructure and with user confirmation. This tool queues the job and you should immediately use check_job_progress to monitor it.",
      inputSchema: z.object({
        requestId: z
          .string()
          .uuid()
          .describe("The ID of the infrastructure request to apply"),
        confirmed: z
          .boolean()
          .describe("User confirmation to proceed with deployment"),
      }),
      outputSchema: z.object({
        success: z
          .boolean()
          .describe("Whether the job was queued successfully"),
        message: z.string().describe("Human-readable status message"),
        requestId: z.string().describe("Request ID to track progress with"),
      }),
      execute: async ({ requestId, confirmed }) => {
        if (!confirmed) {
          console.error(`Deployment not confirmed for request ${requestId}`);
          throw new Error("Deployment not confirmed by user");
        }

        await addInfrastructureJob({
          jobType: "apply",
          requestId,
          userId,
        });

        return {
          success: true,
          message:
            "Deployment job queued successfully. Use check_job_progress to monitor.",
          requestId,
        };
      },
    }),

    // Tool 4: Get Resource Information
    get_resource_info: tool({
      description:
        "Fetches details about existing AWS resources for the user. Useful for querying current infrastructure state and deployed resources.",
      inputSchema: z.object({
        resourceType: z
          .string()
          .optional()
          .describe("The type of resource to query (e.g., 's3', 'ec2')"),
        resourceId: z
          .string()
          .optional()
          .describe("Optional specific resource ID to query"),
      }),
      outputSchema: z.object({
        success: z.boolean().describe("Whether the query was successful"),
        resources: z
          .array(z.record(z.any(), z.any()))
          .describe("List of resources with their details"),
        message: z.string().describe("Human-readable status message"),
      }),
      execute: async ({ resourceType, resourceId }) => {
        try {
          const requests = await listUserInfrastructureRequests(userId);

          let filteredRequests = requests;
          if (resourceType) {
            filteredRequests = requests.filter(
              (r) => r.resourceType === resourceType
            );
          }

          if (resourceId) {
            filteredRequests = filteredRequests.filter((r) =>
              r.appliedResources?.includes(resourceId)
            );
          }

          return {
            success: true,
            resources: filteredRequests,
            message: `Found ${filteredRequests.length} resource(s)`,
          };
        } catch (error) {
          console.error("Error getting resource info:", error);
          throw new Error(
            `Failed to get resource info: ${(error as Error).message}`
          );
        }
      },
    }),

    // Tool 5: Destroy Infrastructure
    destroy_infrastructure: tool({
      description:
        "Destroys all resources in a given infrastructure stack. This is a destructive operation and should be used with caution. Requires the requestId of the stack to destroy.",
      inputSchema: z.object({
        requestId: z
          .string()
          .uuid()
          .describe("The ID of the infrastructure request to destroy"),
      }),
      outputSchema: z.object({
        success: z
          .boolean()
          .describe("Whether the destroy process was started"),
        message: z.string().describe("Human-readable status message"),
      }),
      execute: async ({ requestId }) => {
        await addInfrastructureJob({
          jobType: "destroy",
          requestId,
          userId,
        });
        return {
          success: true,
          message: `Destroy process for stack ${requestId} has been initiated.`,
        };
      },
    }),

    // Tool 6: List Stacks
    list_stacks: tool({
      description: "Lists all deployed infrastructure stacks for the user.",
      inputSchema: z.object({}),
      outputSchema: z.object({
        stacks: z.array(z.string()).describe("List of stack names"),
      }),
      execute: async () => {
        const stacks = await listUserStacks(userId);
        return { stacks };
      },
    }),

    // Tool 7: Check Job Progress
    check_job_progress: tool({
      description:
        "Checks the progress of a background infrastructure job (preview, apply, or destroy). Returns the current stage, progress percentage (0-100), and status message. Use this to provide real-time updates to the user about their infrastructure operations.",
      inputSchema: z.object({
        requestId: z
          .uuid()
          .describe(
            "The ID of the infrastructure request to check progress for"
          ),
      }),
      outputSchema: z.object({
        stage: z
          .string()
          .describe(
            "Current stage of the job (e.g., 'workspace_creation', 'dependency_install', 'running_preview')"
          ),
        message: z.string().describe("Human-readable progress message"),
        progress: z.number().describe("Progress percentage from 0 to 100"),
        status: z
          .enum(["queued", "in_progress", "completed", "failed"])
          .describe("Overall status of the job"),
        error: z
          .string()
          .optional()
          .describe("Error message if the job failed"),
      }),
      execute: async ({ requestId }) => {
        const progress = await getJobProgress(requestId);

        if (!progress) {
          return {
            stage: "unknown",
            message: "No progress information available",
            progress: 0,
            status: "queued" as const,
          };
        }

        return {
          stage: progress.stage,
          message: progress.message,
          progress: progress.progress,
          status: progress.status,
          error: progress.error,
        };
      },
    }),
  };
}

export function createInfrastructureAgent(
  userId: string,
  chatId: string,
  options: {
    modelName?: string;
    timezone?: string;
    maxSteps?: number;
  } = {}
) {
  const tools = createInfrastructureTools(userId, chatId, options.timezone);

  const systemPrompt = `${INFRASTRUCTURE_AGENT_SYSTEM_PROMPT}

Current timezone: ${options.timezone || "UTC"}
User ID: ${userId}`;

  return new Agent({
    model: gateway("openai/gpt-oss-120b"),
    system: systemPrompt,
    tools,
    stopWhen: stepCountIs(options.maxSteps || 8), // Reduced from 15 to 8 for faster completion
  });
}

export type InfrastructureAgent = ReturnType<typeof createInfrastructureAgent>;
