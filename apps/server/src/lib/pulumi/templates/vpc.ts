// Pulumi VPC Template

export interface VPCConfig {
  vpcName: string;
  cidrBlock?: string;
  enableDnsHostnames?: boolean;
  enableDnsSupport?: boolean;
  publicSubnets?: boolean;
  privateSubnets?: boolean;
}

export function generateVPCCode(config: VPCConfig): string {
  const {
    vpcName,
    cidrBlock = "10.0.0.0/16",
    enableDnsHostnames = true,
    enableDnsSupport = true,
    publicSubnets = true,
    privateSubnets = true,
  } = config;

  const sanitizedName = vpcName.replace(/-/g, "");

  return `import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";

// Get the available availability zones
const available = aws.getAvailabilityZones({ state: "available" });

// Create VPC: ${vpcName}
const ${sanitizedName}Vpc = new aws.ec2.Vpc("${vpcName}", {
    cidrBlock: "${cidrBlock}",
    enableDnsHostnames: ${enableDnsHostnames},
    enableDnsSupport: ${enableDnsSupport},
    tags: {
        Name: "${vpcName}",
        ManagedBy: "pulumi",
    },
});

// Create Internet Gateway
const ${sanitizedName}InternetGateway = new aws.ec2.InternetGateway("${vpcName}-igw", {
    vpcId: ${sanitizedName}Vpc.id,
    tags: {
        Name: "${vpcName}-igw",
        ManagedBy: "pulumi",
    },
});

${
  publicSubnets
    ? `// Create public subnets
const ${sanitizedName}PublicSubnet1 = new aws.ec2.Subnet("${vpcName}-public-1", {
    vpcId: ${sanitizedName}Vpc.id,
    cidrBlock: "10.0.1.0/24",
    availabilityZone: available.then(available => available.names[0]),
    mapPublicIpOnLaunch: true,
    tags: {
        Name: "${vpcName}-public-1",
        Type: "public",
        ManagedBy: "pulumi",
    },
});

const ${sanitizedName}PublicSubnet2 = new aws.ec2.Subnet("${vpcName}-public-2", {
    vpcId: ${sanitizedName}Vpc.id,
    cidrBlock: "10.0.2.0/24",
    availabilityZone: available.then(available => available.names[1]),
    mapPublicIpOnLaunch: true,
    tags: {
        Name: "${vpcName}-public-2",
        Type: "public",
        ManagedBy: "pulumi",
    },
});

// Create public route table
const ${sanitizedName}PublicRouteTable = new aws.ec2.RouteTable("${vpcName}-public-rt", {
    vpcId: ${sanitizedName}Vpc.id,
    routes: [{
        cidrBlock: "0.0.0.0/0",
        gatewayId: ${sanitizedName}InternetGateway.id,
    }],
    tags: {
        Name: "${vpcName}-public-rt",
        ManagedBy: "pulumi",
    },
});

// Associate public subnets with public route table
new aws.ec2.RouteTableAssociation("${vpcName}-public-1-rta", {
    subnetId: ${sanitizedName}PublicSubnet1.id,
    routeTableId: ${sanitizedName}PublicRouteTable.id,
});

new aws.ec2.RouteTableAssociation("${vpcName}-public-2-rta", {
    subnetId: ${sanitizedName}PublicSubnet2.id,
    routeTableId: ${sanitizedName}PublicRouteTable.id,
});

`
    : ""
}${
  privateSubnets
    ? `// Create NAT Gateway for private subnets
const ${sanitizedName}NatEip = new aws.ec2.Eip("${vpcName}-nat-eip", {
    domain: "vpc",
    tags: {
        Name: "${vpcName}-nat-eip",
        ManagedBy: "pulumi",
    },
});

const ${sanitizedName}NatGateway = new aws.ec2.NatGateway("${vpcName}-nat", {
    subnetId: ${sanitizedName}PublicSubnet1.id,
    allocationId: ${sanitizedName}NatEip.id,
    tags: {
        Name: "${vpcName}-nat",
        ManagedBy: "pulumi",
    },
});

// Create private subnets
const ${sanitizedName}PrivateSubnet1 = new aws.ec2.Subnet("${vpcName}-private-1", {
    vpcId: ${sanitizedName}Vpc.id,
    cidrBlock: "10.0.11.0/24",
    availabilityZone: available.then(available => available.names[0]),
    tags: {
        Name: "${vpcName}-private-1",
        Type: "private",
        ManagedBy: "pulumi",
    },
});

const ${sanitizedName}PrivateSubnet2 = new aws.ec2.Subnet("${vpcName}-private-2", {
    vpcId: ${sanitizedName}Vpc.id,
    cidrBlock: "10.0.12.0/24",
    availabilityZone: available.then(available => available.names[1]),
    tags: {
        Name: "${vpcName}-private-2",
        Type: "private",
        ManagedBy: "pulumi",
    },
});

// Create private route table
const ${sanitizedName}PrivateRouteTable = new aws.ec2.RouteTable("${vpcName}-private-rt", {
    vpcId: ${sanitizedName}Vpc.id,
    routes: [{
        cidrBlock: "0.0.0.0/0",
        natGatewayId: ${sanitizedName}NatGateway.id,
    }],
    tags: {
        Name: "${vpcName}-private-rt",
        ManagedBy: "pulumi",
    },
});

// Associate private subnets with private route table
new aws.ec2.RouteTableAssociation("${vpcName}-private-1-rta", {
    subnetId: ${sanitizedName}PrivateSubnet1.id,
    routeTableId: ${sanitizedName}PrivateRouteTable.id,
});

new aws.ec2.RouteTableAssociation("${vpcName}-private-2-rta", {
    subnetId: ${sanitizedName}PrivateSubnet2.id,
    routeTableId: ${sanitizedName}PrivateRouteTable.id,
});

`
    : ""
}// Export VPC details
export const vpcId = ${sanitizedName}Vpc.id;
export const vpcCidrBlock = ${sanitizedName}Vpc.cidrBlock;${
    publicSubnets
      ? `
export const publicSubnet1Id = ${sanitizedName}PublicSubnet1.id;
export const publicSubnet2Id = ${sanitizedName}PublicSubnet2.id;`
      : ""
  }${
    privateSubnets
      ? `
export const privateSubnet1Id = ${sanitizedName}PrivateSubnet1.id;
export const privateSubnet2Id = ${sanitizedName}PrivateSubnet2.id;
export const natGatewayId = ${sanitizedName}NatGateway.id;`
      : ""
  }
export const internetGatewayId = ${sanitizedName}InternetGateway.id;
`;
}

export function getVPCDescription(config: VPCConfig): string {
  const features = [];
  if (config.publicSubnets) features.push("public subnets");
  if (config.privateSubnets) features.push("private subnets with NAT gateway");
  if (config.enableDnsHostnames) features.push("DNS hostnames");

  return `VPC "${config.vpcName}" (${
    config.cidrBlock || "10.0.0.0/16"
  }) with ${features.join(", ")}`;
}

export function estimateVPCCost(config: VPCConfig): number {
  let cost = 0;

  // NAT Gateway: ~$32.40/month
  if (config.privateSubnets) {
    cost += 32.4;
  }

  // Elastic IP: ~$3.65/month if not attached
  if (config.privateSubnets) {
    cost += 3.65;
  }

  return cost;
}
