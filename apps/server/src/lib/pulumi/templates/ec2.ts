// Pulumi EC2 Instance Template

import type { EC2InstanceConfigOptions } from "../../infrastructure/config-schemas";

// AMI mapping for different OS types
const AMI_FILTERS: Record<string, { name: string; owner: string }> = {
  "amazon-linux-2": {
    name: "amzn2-ami-hvm-*-x86_64-gp2",
    owner: "amazon",
  },
  "amazon-linux-2023": {
    name: "al2023-ami-*-x86_64",
    owner: "amazon",
  },
  "ubuntu-22.04": {
    name: "ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*",
    owner: "099720109477", // Canonical
  },
  "ubuntu-20.04": {
    name: "ubuntu/images/hvm-ssd/ubuntu-focal-20.04-amd64-server-*",
    owner: "099720109477", // Canonical
  },
};

// Enhanced EC2 instance code generation
export function generateEC2InstanceCodeEnhanced(
  config: EC2InstanceConfigOptions
): string {
  const sanitizedName = config.instanceName.replace(/-/g, "");
  const amiConfig = config.ami?.type && AMI_FILTERS[config.ami.type];

  const securityGroupRules = config.networking?.securityGroupRules || [
    {
      type: "ingress" as const,
      protocol: "tcp" as const,
      fromPort: 22,
      toPort: 22,
      cidrBlocks: ["0.0.0.0/0"],
      description: "Allow SSH",
    },
    {
      type: "ingress" as const,
      protocol: "tcp" as const,
      fromPort: 80,
      toPort: 80,
      cidrBlocks: ["0.0.0.0/0"],
      description: "Allow HTTP",
    },
    {
      type: "ingress" as const,
      protocol: "tcp" as const,
      fromPort: 443,
      toPort: 443,
      cidrBlocks: ["0.0.0.0/0"],
      description: "Allow HTTPS",
    },
  ];

  return `import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";

${
  !config.ami?.customAmiId && amiConfig
    ? `// Get the latest ${config.ami?.type || "Amazon Linux 2023"} AMI
const ami = aws.ec2.getAmi({
    filters: [
        {
            name: "name",
            values: ["${amiConfig.name}"],
        },
        {
            name: "virtualization-type",
            values: ["hvm"],
        },
    ],
    owners: ["${amiConfig.owner}"],
    mostRecent: true,
});
`
    : ""
}${
    config.iamRole
      ? `
// Create IAM role for EC2 instance
const ${sanitizedName}Role = new aws.iam.Role("${config.instanceName}-role", {
    assumeRolePolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [{
            Action: "sts:AssumeRole",
            Effect: "Allow",
            Principal: {
                Service: "ec2.amazonaws.com",
            },
        }],
    }),
    tags: ${JSON.stringify(
      config.tags || {
        Name: `${config.instanceName}-role`,
        ManagedBy: "pulumi",
      }
    )},
});
${
  config.iamRole.policies && config.iamRole.policies.length > 0
    ? config.iamRole.policies
        .map(
          (policyArn, idx) => `
// Attach policy ${idx + 1}
new aws.iam.RolePolicyAttachment("${config.instanceName}-policy-${idx + 1}", {
    role: ${sanitizedName}Role.name,
    policyArn: "${policyArn}",
});`
        )
        .join("")
    : ""
}

// Create instance profile
const ${sanitizedName}InstanceProfile = new aws.iam.InstanceProfile("${
          config.instanceName
        }-profile", {
    role: ${sanitizedName}Role.name,
});
`
      : ""
  }
// Create security group for ${config.instanceName}
const ${sanitizedName}SecurityGroup = new aws.ec2.SecurityGroup("${
    config.instanceName
  }-sg", {
    description: "Security group for ${config.instanceName}",${
    config.networking?.vpcId
      ? `
    vpcId: "${config.networking.vpcId}",`
      : ""
  }
    ingress: [${securityGroupRules
      .filter((r) => r.type === "ingress")
      .map(
        (rule) => `
        {
            protocol: "${rule.protocol}",
            fromPort: ${rule.fromPort},
            toPort: ${rule.toPort},${
          rule.cidrBlocks
            ? `
            cidrBlocks: ${JSON.stringify(rule.cidrBlocks)},`
            : ""
        }${
          rule.description
            ? `
            description: "${rule.description}",`
            : ""
        }
        }`
      )
      .join(",")}
    ],
    egress: [${
      securityGroupRules.filter((r) => r.type === "egress").length > 0
        ? securityGroupRules
            .filter((r) => r.type === "egress")
            .map(
              (rule) => `
        {
            protocol: "${rule.protocol}",
            fromPort: ${rule.fromPort},
            toPort: ${rule.toPort},${
                rule.cidrBlocks
                  ? `
            cidrBlocks: ${JSON.stringify(rule.cidrBlocks)},`
                  : ""
              }${
                rule.description
                  ? `
            description: "${rule.description}",`
                  : ""
              }
        }`
            )
            .join(",")
        : `
        {
            protocol: "-1",
            fromPort: 0,
            toPort: 0,
            cidrBlocks: ["0.0.0.0/0"],
            description: "Allow all outbound traffic",
        }`
    }
    ],
    tags: ${JSON.stringify(
      config.tags || { Name: `${config.instanceName}-sg`, ManagedBy: "pulumi" }
    )},
});

// Create EC2 instance: ${config.instanceName}
const ${sanitizedName}Instance = new aws.ec2.Instance("${
    config.instanceName
  }", {
    instanceType: "${config.instanceType}",
    ami: ${
      config.ami?.customAmiId
        ? `"${config.ami.customAmiId}"`
        : "ami.then(ami => ami.id)"
    },${
    config.keyName
      ? `
    keyName: "${config.keyName}",`
      : ""
  }${
    config.networking?.subnetId
      ? `
    subnetId: "${config.networking.subnetId}",`
      : ""
  }
    vpcSecurityGroupIds: [${sanitizedName}SecurityGroup.id],${
    config.networking?.associatePublicIp !== undefined
      ? `
    associatePublicIpAddress: ${config.networking.associatePublicIp},`
      : ""
  }${
    config.userData
      ? `
    userData: \`${config.userData}\`,`
      : ""
  }${
    config.iamRole
      ? `
    iamInstanceProfile: ${sanitizedName}InstanceProfile.name,`
      : ""
  }${
    config.monitoring?.detailedMonitoring
      ? `
    monitoring: true,`
      : ""
  }${
    config.availabilityZone
      ? `
    availabilityZone: "${config.availabilityZone}",`
      : ""
  }${
    config.rootVolume
      ? `
    rootBlockDevice: {
        volumeSize: ${config.rootVolume.size},
        volumeType: "${config.rootVolume.volumeType}",${
          config.rootVolume.iops
            ? `
        iops: ${config.rootVolume.iops},`
            : ""
        }${
          config.rootVolume.encrypted
            ? `
        encrypted: true,`
            : ""
        }
        deleteOnTermination: true,
    },`
      : ""
  }
    tags: ${JSON.stringify(
      config.tags || {
        Name: config.instanceName,
        Environment: "production",
        ManagedBy: "pulumi",
      }
    )},
});

// Export instance details
export const instanceId = ${sanitizedName}Instance.id;
export const instancePublicIp = ${sanitizedName}Instance.publicIp;
export const instancePrivateIp = ${sanitizedName}Instance.privateIp;
export const instancePublicDns = ${sanitizedName}Instance.publicDns;
export const instanceAvailabilityZone = ${sanitizedName}Instance.availabilityZone;
export const securityGroupId = ${sanitizedName}SecurityGroup.id;
${
  config.iamRole
    ? `export const instanceProfileArn = ${sanitizedName}InstanceProfile.arn;`
    : ""
}
`;
}
