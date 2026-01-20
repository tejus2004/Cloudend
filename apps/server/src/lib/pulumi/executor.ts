import { execSync, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import * as pulumi from "@pulumi/pulumi/automation";
import { updateJobProgress } from "../job-progress";

function isPulumiCliInstalled(): boolean {
  try {
    execSync("pulumi version", { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

export interface PulumiExecutionConfig {
  projectName: string;
  stackName: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  userId?: string; // Optional user ID for organizing state files
  requestId?: string; // Optional request ID for progress tracking
}

export interface PreviewResult {
  success: boolean;
  preview: string;
  resources: Array<{
    type: string;
    name: string;
    action: "create" | "update" | "delete" | "replace";
  }>;
  message: string;
  error?: string;
}

export interface ApplyResult {
  success: boolean;
  output: string;
  resources: string[];
  message: string;
  error?: string;
}

/**
 * Get the persistent workspace directory for Pulumi state
 * Uses data/ folder in the project root for state management
 */
function getPersistentWorkDir(config: PulumiExecutionConfig): string {
  // Use project root's data/ directory
  // If running from compiled dist folder, we need to go up to the monorepo root
  const projectRoot = process.cwd();

  // Detect if we're in the apps/server directory or apps/server/dist
  const isInDist = projectRoot.includes("/dist");
  const pathToRoot = isInDist
    ? "../../../data/pulumi-state"
    : "../../data/pulumi-state";
  const dataDir = path.resolve(projectRoot, pathToRoot);

  // Organize by user ID if provided, otherwise use 'default'
  const userDir = config.userId ? config.userId : "default";
  const workDir = path.join(dataDir, userDir, config.projectName);

  // Create directory structure if it doesn't exist
  if (!fs.existsSync(workDir)) {
    fs.mkdirSync(workDir, { recursive: true });
    console.log(`Created Pulumi workspace directory: ${workDir}`);
  }

  return workDir;
}

/**
 * Create a Pulumi workspace with the given configuration
 * Uses persistent file-based state in data/ folder
 * Writes the Pulumi code to an index.ts file in the workspace
 */
async function createWorkspace(
  config: PulumiExecutionConfig,
  pulumiCode: string
): Promise<pulumi.Stack> {
  console.log("[createWorkspace] Starting...");

  // Check if Pulumi CLI is installed
  if (!isPulumiCliInstalled()) {
    console.error("[createWorkspace] Pulumi CLI is not installed!");
    console.error(
      "Please install Pulumi CLI: https://www.pulumi.com/docs/install/"
    );
    console.error("For macOS: brew install pulumi");
    console.error("For other systems: curl -fsSL https://get.pulumi.com | sh");
    throw new Error(
      "Pulumi CLI is not installed. Please install it to continue."
    );
  }

  console.log("[createWorkspace] Pulumi CLI detected");

  try {
    // Update progress: Starting workspace creation
    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "workspace_creation",
        message: "Setting up Pulumi workspace...",
        progress: 10,
        status: "in_progress",
      });
    }

    // Determine the root path to the 'data' directory
    const projectRoot = process.cwd(); // apps/server
    const dataDir = path.resolve(projectRoot, "../../data");

    // 1. Set PULUMI_HOME to a local directory to isolate it
    const pulumiHomeDir = path.join(dataDir, ".pulumi");
    if (!fs.existsSync(pulumiHomeDir)) {
      fs.mkdirSync(pulumiHomeDir, { recursive: true });
    }
    process.env.PULUMI_HOME = pulumiHomeDir;

    // 2. Explicitly set the backend URL to use the project's data directory
    const backendDir = path.join(dataDir, "pulumi-backend");
    if (!fs.existsSync(backendDir)) {
      fs.mkdirSync(backendDir, { recursive: true });
    }
    process.env.PULUMI_BACKEND_URL = `file://${backendDir}`;

    // 3. Use empty passphrase for local development
    process.env.PULUMI_CONFIG_PASSPHRASE = "";

    console.log(
      `[createWorkspace] PULUMI_HOME set to: ${process.env.PULUMI_HOME}`
    );
    console.log(
      `[createWorkspace] PULUMI_BACKEND_URL set to: ${process.env.PULUMI_BACKEND_URL}`
    );

    const workDir = getPersistentWorkDir(config);
    console.log(`[createWorkspace] workDir: ${workDir}`);

    // Write the Pulumi program to index.ts
    const indexPath = path.join(workDir, "index.ts");
    fs.writeFileSync(indexPath, pulumiCode, "utf-8");
    console.log(`[createWorkspace] Wrote index.ts to ${indexPath}`);

    // Write Pulumi.yaml project file
    const pulumiYamlPath = path.join(workDir, "Pulumi.yaml");
    const pulumiYaml = `name: ${config.projectName}
runtime: nodejs
description: Infrastructure deployment managed by CloudEnd
`;
    fs.writeFileSync(pulumiYamlPath, pulumiYaml, "utf-8");

    // Write package.json with required dependencies
    const packageJsonPath = path.join(workDir, "package.json");
    const packageJson = {
      name: config.projectName,
      main: "index.ts",
      dependencies: {
        "@pulumi/pulumi": "^3.200.0",
        "@pulumi/aws": "^7.7.0",
        "@pulumi/random": "^4.18.4",
      },
    };
    fs.writeFileSync(
      packageJsonPath,
      JSON.stringify(packageJson, null, 2),
      "utf-8"
    );
    console.log("[createWorkspace] Wrote Pulumi.yaml and package.json");

    // Install dependencies BEFORE creating stack
    // Pulumi CLI needs these to validate the TypeScript code
    console.log("[createWorkspace] Installing project dependencies...");

    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "dependency_install",
        message: "Installing Pulumi dependencies...",
        progress: 30,
        status: "in_progress",
      });
    }

    try {
      const installResult = spawnSync("bun", ["install"], {
        cwd: workDir,
        stdio: "inherit",
        env: { ...process.env },
        timeout: 300_000, // 5 minutes
      });

      if (installResult.error) {
        console.error(
          "[createWorkspace] spawnSync error:",
          installResult.error
        );
        throw installResult.error;
      }

      if (installResult.status !== 0) {
        throw new Error(
          `bun install failed with exit code ${installResult.status}`
        );
      }

      console.log("[createWorkspace] Dependencies installed successfully");
    } catch (installError) {
      console.error(
        "[createWorkspace] Failed to install dependencies:",
        installError
      );
      throw new Error(
        `Failed to install dependencies: ${(installError as Error).message}`
      );
    }

    // Create or select stack with timeout wrapper
    console.log(
      `[createWorkspace] Creating or selecting stack '${config.stackName}'...`
    );
    console.log(`[createWorkspace] Using workDir: ${workDir}`);
    console.log("[createWorkspace] Environment variables:");
    console.log(`  PULUMI_HOME: ${pulumiHomeDir}`);
    console.log(`  PULUMI_BACKEND_URL: file://${backendDir}`);
    console.log("  PULUMI_CONFIG_PASSPHRASE: <empty>");

    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "stack_creation",
        message: "Creating Pulumi stack...",
        progress: 50,
        status: "in_progress",
      });
    }

    // Wrap the createOrSelectStack call with a timeout
    const stackCreationStart = Date.now();
    console.log(
      `[createWorkspace] Starting stack creation at ${new Date().toISOString()}`
    );

    const stackPromise = pulumi.LocalWorkspace.createOrSelectStack(
      {
        stackName: config.stackName,
        workDir,
      },
      {
        envVars: {
          PULUMI_HOME: pulumiHomeDir,
          PULUMI_BACKEND_URL: `file://${backendDir}`,
          PULUMI_CONFIG_PASSPHRASE: "",
        },
      }
    )
      .then((stack) => {
        const elapsed = Date.now() - stackCreationStart;
        console.log(
          `[createWorkspace] Stack creation succeeded after ${elapsed}ms`
        );
        return stack;
      })
      .catch((error) => {
        const elapsed = Date.now() - stackCreationStart;
        console.error(
          `[createWorkspace] Stack creation failed after ${elapsed}ms:`,
          error
        );
        throw error;
      });

    // Add a timeout to prevent hanging (increased to 60 seconds)
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        const elapsed = Date.now() - stackCreationStart;
        console.error(
          `[createWorkspace] Stack creation TIMEOUT after ${elapsed}ms`
        );
        reject(new Error("Pulumi stack creation timed out after 60 seconds"));
      }, 60_000);
    });

    const stack = await Promise.race([stackPromise, timeoutPromise]);
    console.log("[createWorkspace] Stack created/selected successfully.");

    // Set AWS configuration using the stack object
    console.log("[createWorkspace] Setting AWS config...");

    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "aws_config",
        message: "Configuring AWS credentials...",
        progress: 60,
        status: "in_progress",
      });
    }

    await stack.setConfig("aws:region", { value: config.region });
    await stack.setConfig("aws:accessKey", {
      value: config.accessKeyId,
      secret: true,
    });
    await stack.setConfig("aws:secretKey", {
      value: config.secretAccessKey,
      secret: true,
    });
    console.log("[createWorkspace] AWS config set successfully.");

    return stack;
  } catch (error) {
    console.error("[createWorkspace] An error occurred:", error);
    if (error instanceof Error) {
      console.error("[createWorkspace] Error message:", error.message);
      console.error("[createWorkspace] Error stack:", error.stack);
    }
    throw error; // Re-throw the error to be caught by the worker
  }
}

/**
 * Preview infrastructure changes without applying them
 */
export async function previewInfrastructure(
  config: PulumiExecutionConfig,
  pulumiCode: string
): Promise<PreviewResult> {
  try {
    console.log(
      `Starting preview for project ${config.projectName} in region ${config.region}`
    );

    // Create workspace with the Pulumi code (dependencies installed inside)
    const stack = await createWorkspace(config, pulumiCode);

    // Install required plugins with timeout
    console.log("Installing AWS plugin...");

    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "plugin_install",
        message: "Installing AWS plugin...",
        progress: 70,
        status: "in_progress",
      });
    }

    try {
      await stack.workspace.installPlugin("aws", "v6.70.0");
      console.log("AWS plugin installed successfully");
    } catch (pluginError) {
      console.error("Failed to install AWS plugin:", pluginError);
      throw new Error(
        `Failed to install AWS plugin: ${(pluginError as Error).message}`
      );
    }

    // Run preview with timeout protection
    console.log("Running Pulumi preview...");

    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "running_preview",
        message: "Running Pulumi preview...",
        progress: 80,
        status: "in_progress",
      });
    }

    const previewResult = await stack.preview({
      onOutput: (msg) => console.log("[Pulumi Preview]:", msg),
    });

    // Parse preview results
    const resources = previewResult.changeSummary
      ? Object.entries(previewResult.changeSummary).flatMap(
          ([action, count]) => {
            if (count && typeof count === "number" && count > 0) {
              // Map action to our type
              const mappedAction = action
                .replace("+", "create")
                .replace("~", "update")
                .replace("-", "delete")
                .replace("+-", "replace") as
                | "create"
                | "update"
                | "delete"
                | "replace";

              return Array.from({ length: count }, (_, i) => ({
                type: "unknown",
                name: `resource-${i}`,
                action: mappedAction,
              }));
            }
            return [];
          }
        )
      : [];

    // Don't cleanup workspace - keep state persistent
    console.log(`Pulumi state persisted in: ${stack.workspace.workDir}`);

    return {
      success: true,
      preview: previewResult.stdout || "Preview completed successfully",
      resources,
      message: `Preview shows ${resources.length} change(s) to be made`,
    };
  } catch (error) {
    console.error("Preview error:", error);
    return {
      success: false,
      preview: "",
      resources: [],
      message: "Failed to preview infrastructure",
      error: (error as Error).message,
    };
  }
}

/**
 * Apply infrastructure changes
 */
export async function applyInfrastructure(
  config: PulumiExecutionConfig,
  pulumiCode: string
): Promise<ApplyResult> {
  try {
    console.log(
      `Starting apply for project ${config.projectName} in region ${config.region}`
    );

    // Create workspace with the Pulumi code (dependencies installed inside)
    const stack = await createWorkspace(config, pulumiCode);

    // Install required plugins with timeout
    console.log("Installing AWS plugin...");

    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "plugin_install",
        message: "Installing AWS plugin...",
        progress: 70,
        status: "in_progress",
      });
    }

    try {
      await stack.workspace.installPlugin("aws", "v6.70.0");
      console.log("AWS plugin installed successfully");
    } catch (pluginError) {
      console.error("Failed to install AWS plugin:", pluginError);
      throw new Error(
        `Failed to install AWS plugin: ${(pluginError as Error).message}`
      );
    }

    // Run update (apply) with timeout protection
    console.log("Running Pulumi up...");

    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "running_apply",
        message: "Deploying infrastructure to AWS...",
        progress: 80,
        status: "in_progress",
      });
    }

    const upResult = await stack.up({
      onOutput: (msg) => console.log("[Pulumi Apply]:", msg),
    });

    // Get deployed resources
    const resources: string[] = [];
    if (upResult.outputs) {
      Object.entries(upResult.outputs).forEach(([key, value]) => {
        if (value && typeof value === "object" && "value" in value) {
          resources.push(`${key}: ${value.value}`);
        }
      });
    }

    // Don't cleanup workspace - keep state persistent
    console.log(`Pulumi state persisted in: ${stack.workspace.workDir}`);

    return {
      success: true,
      output: upResult.stdout || "Infrastructure deployed successfully",
      resources,
      message: `Successfully deployed ${resources.length} resource(s)`,
    };
  } catch (error) {
    console.error("Apply error:", error);
    return {
      success: false,
      output: "",
      resources: [],
      message: "Failed to deploy infrastructure",
      error: (error as Error).message,
    };
  }
}

/**
 * Destroy infrastructure resources
 */
export async function destroyInfrastructure(
  config: PulumiExecutionConfig,
  pulumiCode: string
): Promise<ApplyResult> {
  try {
    // Create workspace with the Pulumi code (dependencies installed inside)
    const stack = await createWorkspace(config, pulumiCode);

    // Install required plugins with timeout
    console.log("Installing AWS plugin...");

    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "plugin_install",
        message: "Installing AWS plugin...",
        progress: 70,
        status: "in_progress",
      });
    }

    await stack.workspace.installPlugin("aws", "v6.70.0");

    // Run destroy
    console.log("Running Pulumi destroy...");

    if (config.requestId) {
      await updateJobProgress(config.requestId, {
        stage: "running_destroy",
        message: "Destroying infrastructure...",
        progress: 80,
        status: "in_progress",
      });
    }

    const destroyResult = await stack.destroy({
      onOutput: (msg) => console.log(msg),
    });

    // Don't cleanup workspace - keep state persistent
    console.log(`Pulumi state persisted in: ${stack.workspace.workDir}`);

    return {
      success: true,
      output: destroyResult.stdout || "Infrastructure destroyed successfully",
      resources: [],
      message: "Successfully destroyed infrastructure",
    };
  } catch (error) {
    console.error("Destroy error:", error);
    return {
      success: false,
      output: "",
      resources: [],
      message: "Failed to destroy infrastructure",
      error: (error as Error).message,
    };
  }
}

/**
 * List all Pulumi stacks for a user
 * Useful for displaying deployed infrastructure
 */
export async function listUserStacks(userId: string): Promise<string[]> {
  try {
    const projectRoot = process.cwd();
    const isInDist = projectRoot.includes("/dist");
    const pathToRoot = isInDist
      ? "../../../data/pulumi-state"
      : "../../data/pulumi-state";
    const dataDir = path.resolve(projectRoot, pathToRoot);
    const userDir = path.join(dataDir, userId);

    if (!fs.existsSync(userDir)) {
      return [];
    }

    // Get all project directories
    const projects = fs
      .readdirSync(userDir, { withFileTypes: true })
      .filter((dirent) => dirent.isDirectory())
      .map((dirent) => dirent.name);

    return projects;
  } catch (error) {
    console.error("Failed to list user stacks:", error);
    return [];
  }
}
