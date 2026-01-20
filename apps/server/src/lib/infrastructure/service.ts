import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import { awsCredentials, infrastructureRequests } from "../../db/schema/chats";
import { decrypt } from "../crypto";
import {
  buildEnhancedInfrastructurePlan,
  type InfrastructurePlan,
  type InfrastructurePlanInput,
} from "./planner";

interface CreateRequestInput extends InfrastructurePlanInput {
  userId: string;
  chatId: string;
  requirements: string;
}

export interface InfrastructureRequestRecord extends InfrastructurePlan {
  id: string;
  resourceType: InfrastructurePlanInput["resourceType"];
  resourceName: string;
}

export interface AwsExecutionCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
}

export async function createInfrastructureRequest({
  userId,
  chatId,
  requirements,
  ...planInput
}: CreateRequestInput): Promise<InfrastructureRequestRecord> {
  // Always use enhanced planner
  const plan = buildEnhancedInfrastructurePlan(planInput);
  const requestId = crypto.randomUUID();

  await db.insert(infrastructureRequests).values({
    id: requestId,
    userId,
    chatId,
    userQuery: requirements,
    resourceType: planInput.resourceType,
    resourceName: planInput.resourceName,
    generatedCode: plan.code,
    estimatedCost: plan.estimatedCost,
    status: "generated",
  });

  return {
    id: requestId,
    resourceType: planInput.resourceType,
    resourceName: planInput.resourceName,
    ...plan,
  };
}

export async function getInfrastructureRequestById(
  userId: string,
  requestId: string
) {
  const [request] = await db
    .select()
    .from(infrastructureRequests)
    .where(
      and(
        eq(infrastructureRequests.id, requestId),
        eq(infrastructureRequests.userId, userId)
      )
    )
    .limit(1);

  return request;
}

export async function updateInfrastructureRequest(
  requestId: string,
  updates: Partial<typeof infrastructureRequests.$inferInsert>
) {
  await db
    .update(infrastructureRequests)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(infrastructureRequests.id, requestId));
}

export async function listUserInfrastructureRequests(userId: string) {
  const rows = await db
    .select()
    .from(infrastructureRequests)
    .where(eq(infrastructureRequests.userId, userId));

  return rows.map((row) => ({
    id: row.id,
    resourceType: row.resourceType,
    resourceName: row.resourceName,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    estimatedCost: row.estimatedCost,
    appliedResources: row.appliedResources,
  }));
}

export async function getActiveAwsCredentials(
  userId: string
): Promise<AwsExecutionCredentials | null> {
  const [credentials] = await db
    .select()
    .from(awsCredentials)
    .where(
      and(eq(awsCredentials.userId, userId), eq(awsCredentials.isActive, true))
    )
    .limit(1);

  if (!credentials) {
    return null;
  }

  try {
    return {
      accessKeyId: decrypt(credentials.accessKeyId),
      secretAccessKey: decrypt(credentials.secretAccessKey),
      region: credentials.region,
    };
  } catch (error) {
    throw new Error(
      "Failed to decrypt stored AWS credentials. Please update your credentials and try again."
    );
  }
}
