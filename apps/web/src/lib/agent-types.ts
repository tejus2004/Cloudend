/**
 * Agent Tool Types for Client-Side Rendering
 *
 * These types match the server Agent's tool outputs for rendering purposes only.
 * The client never executes these tools - only displays their results.
 */

export interface GenerateInfrastructureOutput {
  code: string;
  description: string;
  estimatedCost: number;
  resourceType: string;
  resourceName: string;
  requestId: string;
}

export interface PreviewInfrastructureOutput {
  success: boolean;
  preview: string;
  resources: Array<{
    type: string;
    name: string;
    action: "create" | "update" | "delete" | "replace";
  }>;
  message: string;
}

export interface ApplyInfrastructureOutput {
  success: boolean;
  output: string;
  resources: string[];
  message: string;
}

export interface GetResourceInfoOutput {
  success: boolean;
  resources: Array<Record<string, unknown>>;
  message: string;
}

// Tool type definitions for InferUITool compatibility
export const generateInfrastructureTool = {
  type: "function" as const,
  name: "generate_infrastructure" as const,
  description: "Generate infrastructure code" as const,
  parameters: {
    type: "object" as const,
    properties: {
      resourceType: { type: "string" as const },
      resourceName: { type: "string" as const },
      userQuery: { type: "string" as const },
    },
    required: ["resourceType", "resourceName", "userQuery"] as const,
  },
  output: {} as GenerateInfrastructureOutput,
} as const;

export const previewInfrastructureTool = {
  type: "function" as const,
  name: "preview_infrastructure" as const,
  description: "Preview infrastructure changes" as const,
  parameters: {
    type: "object" as const,
    properties: {
      code: { type: "string" as const },
      resourceType: { type: "string" as const },
      resourceName: { type: "string" as const },
    },
    required: ["code", "resourceType", "resourceName"] as const,
  },
  output: {} as PreviewInfrastructureOutput,
} as const;

export const applyInfrastructureTool = {
  type: "function" as const,
  name: "apply_infrastructure" as const,
  description: "Apply infrastructure changes" as const,
  parameters: {
    type: "object" as const,
    properties: {
      code: { type: "string" as const },
      resourceType: { type: "string" as const },
      resourceName: { type: "string" as const },
    },
    required: ["code", "resourceType", "resourceName"] as const,
  },
  output: {} as ApplyInfrastructureOutput,
} as const;

export const getResourceInfoTool = {
  type: "function" as const,
  name: "get_resource_info" as const,
  description: "Get resource information" as const,
  parameters: {
    type: "object" as const,
    properties: {
      resourceType: { type: "string" as const },
      resourceName: { type: "string" as const },
    },
    required: ["resourceType", "resourceName"] as const,
  },
  output: {} as GetResourceInfoOutput,
} as const;
