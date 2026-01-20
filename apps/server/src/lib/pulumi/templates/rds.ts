// Pulumi RDS Database Template

import type { RDSConfigOptions } from "../../infrastructure/config-schemas";

// Engine version mapping
const ENGINE_VERSIONS: Record<string, string> = {
  postgres: "16.1",
  mysql: "8.0.35",
  mariadb: "10.11.6",
  "oracle-se2": "19.0.0.0.ru-2023-10.rur-2023-10.r1",
  "sqlserver-ex": "15.00.4335.1.v1",
};

// Default ports for engines
const ENGINE_PORTS: Record<string, number> = {
  postgres: 5432,
  mysql: 3306,
  mariadb: 3306,
  "oracle-se2": 1521,
  "sqlserver-ex": 1433,
};

// Enhanced RDS code generation
export function generateRDSCodeEnhanced(config: RDSConfigOptions): string {
  const sanitizedName = config.dbName.replace(/-/g, "");
  const engineVersion = config.storage?.allocatedStorage
    ? ENGINE_VERSIONS[config.engine] || "16.1"
    : ENGINE_VERSIONS[config.engine] || "16.1";
  const defaultPort = ENGINE_PORTS[config.engine] || 5432;

  return `import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as random from "@pulumi/random";

${
  config.networking?.vpcId
    ? ""
    : `// Get the default VPC and its subnets to deploy RDS instance
const defaultVpc = aws.ec2.getVpc({ default: true });
const defaultSubnetIds = defaultVpc.then(vpc => aws.ec2.getSubnetIds({ vpcId: vpc.id }));
`
}
// Generate random password for RDS
const ${sanitizedName}Password = new random.RandomPassword("${config.dbName}-password", {
    length: ${config.credentials?.passwordLength || 16},
    special: true,
    overrideSpecial: "!#$%&*()-_=+[]{}<>:?",
});

// Create DB subnet group
const ${sanitizedName}SubnetGroup = new aws.rds.SubnetGroup("${config.dbName}-subnet-group", {
    subnetIds: ${config.networking?.subnetIds ? JSON.stringify(config.networking.subnetIds) : "defaultSubnetIds.then(subnets => subnets.ids)"},
    tags: ${JSON.stringify(config.tags || { Name: `${config.dbName}-subnet-group`, ManagedBy: "pulumi" })},
});

// Create security group for RDS
const ${sanitizedName}SecurityGroup = new aws.ec2.SecurityGroup("${config.dbName}-sg", {
    description: "Security group for ${config.dbName} RDS instance",${
      config.networking?.vpcId
        ? `
    vpcId: "${config.networking.vpcId}",`
        : ""
    }
    ingress: [{
        protocol: "tcp",
        fromPort: ${config.networking?.port || defaultPort},
        toPort: ${config.networking?.port || defaultPort},
        cidrBlocks: ${config.networking?.vpcId ? `["10.0.0.0/16"]` : "[defaultVpc.then(vpc => vpc.cidrBlock)]"}, // Allow from VPC
        description: "Allow ${config.engine} access",
    }],
    egress: [{
        protocol: "-1",
        fromPort: 0,
        toPort: 0,
        cidrBlocks: ["0.0.0.0/0"],
    }],
    tags: ${JSON.stringify(config.tags || { Name: `${config.dbName}-sg`, ManagedBy: "pulumi" })},
});
${
  config.parameterGroup?.parameters &&
  config.parameterGroup.parameters.length > 0
    ? `
// Create parameter group for database tuning
const ${sanitizedName}ParameterGroup = new aws.rds.ParameterGroup("${config.dbName}-params", {
    family: "${config.parameterGroup.family || `${config.engine}16`}",
    parameters: [${config.parameterGroup.parameters
      .map(
        (p) => `
        { name: "${p.name}", value: "${p.value}" }`
      )
      .join(",")}
    ],
    tags: ${JSON.stringify(config.tags || { Name: `${config.dbName}-params`, ManagedBy: "pulumi" })},
});
`
    : ""
}${
  config.performance?.enhancedMonitoring
    ? `
// Create IAM role for enhanced monitoring
const ${sanitizedName}MonitoringRole = new aws.iam.Role("${config.dbName}-monitoring-role", {
    assumeRolePolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [{
            Action: "sts:AssumeRole",
            Effect: "Allow",
            Principal: {
                Service: "monitoring.rds.amazonaws.com",
            },
        }],
    }),
});

// Attach monitoring policy
new aws.iam.RolePolicyAttachment("${config.dbName}-monitoring-policy", {
    role: ${sanitizedName}MonitoringRole.name,
    policyArn: "arn:aws:iam::aws:policy/service-role/AmazonRDSEnhancedMonitoringRole",
});
`
    : ""
}
// Create RDS instance: ${config.dbName}
const ${sanitizedName}Instance = new aws.rds.Instance("${config.dbName}", {
    identifier: "${config.dbName}",
    engine: "${config.engine}",
    engineVersion: "${engineVersion}",
    instanceClass: "${config.instanceClass}",
    allocatedStorage: ${config.storage?.allocatedStorage || 20},${
      config.storage?.maxAllocatedStorage
        ? `
    maxAllocatedStorage: ${config.storage.maxAllocatedStorage},`
        : ""
    }
    storageType: "${config.storage?.storageType || "gp3"}",${
      config.storage?.iops
        ? `
    iops: ${config.storage.iops},`
        : ""
    }
    storageEncrypted: ${config.storage?.storageEncrypted ?? true},${
      config.storage?.kmsKeyId
        ? `
    kmsKeyId: "${config.storage.kmsKeyId}",`
        : ""
    }
    dbName: "${config.dbName.replace(/-/g, "_")}",
    username: "${config.credentials?.username || "admin"}",
    password: ${sanitizedName}Password.result,
    skipFinalSnapshot: ${config.backup?.skipFinalSnapshot ?? true},
    finalSnapshotIdentifier: "${config.dbName}-final-snapshot",
    multiAz: ${config.multiAz ?? false},${
      config.networking?.publiclyAccessible !== undefined
        ? `
    publiclyAccessible: ${config.networking.publiclyAccessible},`
        : ""
    }
    port: ${config.networking?.port || defaultPort},
    vpcSecurityGroupIds: [${sanitizedName}SecurityGroup.id],
    dbSubnetGroupName: ${sanitizedName}SubnetGroup.name,${
      config.parameterGroup?.parameters
        ? `
    parameterGroupName: ${sanitizedName}ParameterGroup.name,`
        : ""
    }
    backupRetentionPeriod: ${config.backup?.retentionPeriod || 7},${
      config.backup?.backupWindow
        ? `
    backupWindow: "${config.backup.backupWindow}",`
        : `
    backupWindow: "03:00-04:00",`
    }${
      config.backup?.maintenanceWindow
        ? `
    maintenanceWindow: "${config.backup.maintenanceWindow}",`
        : `
    maintenanceWindow: "sun:04:00-sun:05:00",`
    }${
      config.performance?.performanceInsightsEnabled
        ? `
    performanceInsightsEnabled: true,
    performanceInsightsRetentionPeriod: ${config.performance.performanceInsightsRetentionPeriod || 7},`
        : ""
    }${
      config.performance?.enhancedMonitoring
        ? `
    monitoringInterval: ${config.performance.monitoringInterval || 60},
    monitoringRoleArn: ${sanitizedName}MonitoringRole.arn,`
        : ""
    }${
      config.performance?.cloudwatchLogsExports &&
      config.performance.cloudwatchLogsExports.length > 0
        ? `
    enabledCloudwatchLogsExports: ${JSON.stringify(config.performance.cloudwatchLogsExports)},`
        : ""
    }${
      config.deletionProtection
        ? `
    deletionProtection: true,`
        : ""
    }
    copyTagsToSnapshot: true,
    tags: ${JSON.stringify(config.tags || { Name: config.dbName, Environment: "production", ManagedBy: "pulumi" })},
});

// Export database details
export const dbInstanceId = ${sanitizedName}Instance.id;
export const dbEndpoint = ${sanitizedName}Instance.endpoint;
export const dbAddress = ${sanitizedName}Instance.address;
export const dbPort = ${sanitizedName}Instance.port;
export const dbName = ${sanitizedName}Instance.dbName;
export const dbUsername = "${config.credentials?.username || "admin"}";
export const dbPassword = ${sanitizedName}Password.result;
export const securityGroupId = ${sanitizedName}SecurityGroup.id;
${config.storage?.storageEncrypted ? `export const kmsKeyId = ${sanitizedName}Instance.kmsKeyId;` : ""}
`;
}
