# Pulumi Execution Implementation

## Overview

The agent now properly executes Pulumi infrastructure code using the Pulumi Automation API with a file-based approach.

## How It Works

### 1. **Code Generation** (Agent)

When a user requests infrastructure (e.g., "Create an S3 bucket named mybucket"), the agent:

- Calls the `generate_infrastructure` tool
- Uses template generators to create Pulumi TypeScript code
- Returns the code, cost estimate, and request ID

### 2. **Preview** (Pulumi Automation API)

When the user says "preview" or "yes", the agent:

- Calls the `preview_infrastructure` tool with the request ID
- The executor:
  1. Creates a persistent workspace directory: `data/pulumi-state/{userId}/{projectName}/`
  2. Writes the generated Pulumi code to `index.ts`
  3. Creates `Pulumi.yaml` project file
  4. Creates `package.json` with required dependencies
  5. **Installs dependencies**: First tries `workspace.install()`, falls back to `bun install`, then `npm install`
  6. Installs the AWS Pulumi plugin
  7. Runs `pulumi preview` to show what will be created
  8. Returns preview results with resource changes

### 3. **Deploy** (Pulumi Automation API)

When the user confirms deployment, the agent:

- Calls the `apply_infrastructure` tool with `confirmed: true`
- The executor:
  1. Uses the same workspace directory
  2. **Installs dependencies**: First tries `workspace.install()`, falls back to `bun install`, then `npm install`
  3. Runs `pulumi up` to create the actual AWS resources
  4. Returns deployment results with resource ARNs/IDs

### 4. **Destroy** (Pulumi Automation API)

When the user wants to tear down infrastructure:

- Calls the `destroy_infrastructure` tool
- The executor:
  1. Uses the same workspace directory
  2. **Installs dependencies**: First tries `workspace.install()`, falls back to `bun install`, then `npm install`
  3. Runs `pulumi destroy` to remove AWS resources

## Key Changes from Previous Implementation

### Before (Broken)

```typescript
// ❌ Using eval() - doesn't work with imports
const program: pulumi.PulumiFn = async () => {
  eval(pulumiCode); // Imports not available
};
const stack = await pulumi.LocalWorkspace.createOrSelectStack({ program });
```

### After (Working)

```typescript
// ✅ Write code to file, let Pulumi execute it properly
const workDir = getPersistentWorkDir(config);
fs.writeFileSync(path.join(workDir, "index.ts"), pulumiCode);
fs.writeFileSync(path.join(workDir, "Pulumi.yaml"), projectYaml);
fs.writeFileSync(path.join(workDir, "package.json"), packageJson);

const stack = await pulumi.LocalWorkspace.createOrSelectStack({
  stackName: config.stackName,
  workDir,
});
```

### Latest Improvements (Package Installation)

The executor now properly handles package installation with multiple fallback strategies:

```typescript
// ✅ Robust package installation with fallbacks
try {
  await(stack.workspace as LocalWorkspace).install();
  console.log("Dependencies installed via workspace.install()");
} catch (installError) {
  // Try bun first (project uses bun)
  try {
    execSync("bun install", { cwd: stack.workspace.workDir });
    console.log("Dependencies installed via bun install");
  } catch (bunError) {
    // Fall back to npm
    execSync("npm install", { cwd: stack.workspace.workDir });
    console.log("Dependencies installed via npm install");
  }
}
```

## Workspace Structure

```
data/pulumi-state/
└── {userId}/
    └── infra-{requestId}/
        ├── index.ts              # Generated Pulumi code
        ├── Pulumi.yaml           # Project definition
        ├── package.json          # Dependencies
        ├── Pulumi.dev.yaml       # Stack config (auto-generated)
        └── .pulumi/              # State files (auto-generated)
            └── stacks/
                └── dev.json      # Stack state
```

## Example Flow

### User Request

```
User: Can you create an S3 bucket named "mybucket"
```

### Agent Response

```
Agent:
- Calls generate_infrastructure tool
- Shows generated Pulumi code
- Shows cost estimate ($0.23/month)
- Asks: "Would you like to preview these changes?"
```

### User Confirmation

```
User: Yeah let's preview this
```

### Agent Execution

```
Agent:
- Calls preview_infrastructure tool
- Executor writes files to workspace
- Installs AWS plugin
- Runs pulumi preview
- Shows: "Preview shows 1 change(s) to be made"
- Returns: "+ 1 resource to create"
```

### User Deploy

```
User: Deploy it
```

### Agent Deployment

```
Agent:
- Calls apply_infrastructure with confirmed=true
- Executor runs pulumi up
- Creates actual S3 bucket in AWS
- Returns: Bucket ARN and name
```

## AWS Credentials

The executor uses AWS credentials stored in the database:

- Access Key ID (encrypted)
- Secret Access Key (encrypted)
- Region

These are set as Pulumi config secrets:

```typescript
await stack.setConfig("aws:accessKey", { value: accessKeyId, secret: true });
await stack.setConfig("aws:secretKey", {
  value: secretAccessKey,
  secret: true,
});
await stack.setConfig("aws:region", { value: region });
```

## State Management

- **Persistent**: State files are kept between operations
- **User-isolated**: Each user has their own directory
- **Project-organized**: Each infrastructure request gets its own workspace
- **Git-ignored**: The `data/pulumi-state/` directory is not committed

## Error Handling

The executor handles errors at each step:

1. File write errors
2. Plugin installation errors
3. Pulumi execution errors
4. AWS API errors

All errors are:

- Logged to console
- Returned in the result object
- Stored in the database with the request
- Shown to the user by the agent

## Testing the Flow

### Prerequisites

1. Pulumi CLI installed: `curl -fsSL https://get.pulumi.com | sh`
2. AWS credentials configured in the app
3. Server running: `cd apps/server && bun dev`

### Test Steps

1. Start a chat session
2. Ask: "Create an S3 bucket named test-bucket-123"
3. Wait for code generation
4. Say: "preview"
5. Wait for preview results
6. Say: "deploy it"
7. Check AWS console for the bucket

### Cleanup

To remove test infrastructure:

1. Say: "destroy the bucket"
2. Or manually delete from AWS console
3. Or run: `rm -rf data/pulumi-state/` (removes local state only)

## Future Improvements

1. **Streaming output**: Stream Pulumi output in real-time to the user
2. **Better error messages**: Parse Pulumi errors for user-friendly messages
3. **Resource graphs**: Show visual dependency graphs
4. **Cost tracking**: Track actual AWS costs vs estimates
5. **Multi-region support**: Deploy to multiple regions
6. **Rollback support**: Automatic rollback on deployment failures
