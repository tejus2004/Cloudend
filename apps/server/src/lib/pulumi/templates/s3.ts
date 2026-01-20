// Pulumi S3 Bucket Template

import type { S3BucketConfigOptions } from "../../infrastructure/config-schemas";

// Enhanced config with all options
export function generateS3BucketCodeEnhanced(
  config: S3BucketConfigOptions
): string {
  const sanitizedName = config.bucketName.replace(/-/g, "");

  return `import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as random from "@pulumi/random";

// Create a random string to ensure the bucket name is unique
const randomString = new random.RandomString("${config.bucketName}-random", {
    length: 8,
    special: false,
    upper: false,
});

// Create S3 bucket: ${config.bucketName}
const ${sanitizedName}Bucket = new aws.s3.BucketV2("${config.bucketName}", {
    bucket: pulumi.interpolate\`${config.bucketName}-\${randomString.result}\`,
    ${
      config.tags
        ? `tags: ${JSON.stringify(config.tags, null, 4)},`
        : `tags: {
        Name: "${config.bucketName}",
        Environment: "production",
        ManagedBy: "pulumi",
    },`
    }
});
${
  config.versioning?.enabled
    ? `
// Enable versioning for the bucket
new aws.s3.BucketVersioningV2("${config.bucketName}-versioning", {
    bucket: ${sanitizedName}Bucket.id,
    versioningConfiguration: {
        status: "Enabled",${
          config.versioning.mfaDelete
            ? `
        mfaDelete: "Enabled",`
            : ""
        }
    },
});
`
    : ""
}${
    config.encryption?.enabled
      ? `
// Enable server-side encryption
new aws.s3.BucketServerSideEncryptionConfigurationV2("${
          config.bucketName
        }-encryption", {
    bucket: ${sanitizedName}Bucket.id,
    rules: [{
        applyServerSideEncryptionByDefault: {
            sseAlgorithm: "${config.encryption.sseAlgorithm || "AES256"}",${
          config.encryption.kmsKeyId
            ? `
            kmsMasterKeyId: "${config.encryption.kmsKeyId}",`
            : ""
        }
        },
        bucketKeyEnabled: true,
    }],
});
`
      : ""
  }${
    config.publicAccess
      ? `
// Configure public access settings
new aws.s3.BucketPublicAccessBlock("${config.bucketName}-public-access-block", {
    bucket: ${sanitizedName}Bucket.id,
    blockPublicAcls: ${config.publicAccess.blockPublicAcls},
    blockPublicPolicy: ${config.publicAccess.blockPublicPolicy},
    ignorePublicAcls: ${config.publicAccess.ignorePublicAcls},
    restrictPublicBuckets: ${config.publicAccess.restrictPublicBuckets},
});
`
      : ""
  }${
    config.acl && config.acl !== "private"
      ? `
// Set bucket ACL
new aws.s3.BucketAclV2("${config.bucketName}-acl", {
    bucket: ${sanitizedName}Bucket.id,
    acl: "${config.acl}",
});
`
      : ""
  }${
    config.lifecycleRules && config.lifecycleRules.length > 0
      ? `
// Configure lifecycle rules
new aws.s3.BucketLifecycleConfigurationV2("${config.bucketName}-lifecycle", {
    bucket: ${sanitizedName}Bucket.id,
    rules: [${config.lifecycleRules
      .map(
        (rule, idx) => `
        {
            id: "${rule.id || `rule-${idx + 1}`}",
            status: "${rule.enabled ? "Enabled" : "Disabled"}",${
          rule.prefix
            ? `
            filter: {
                prefix: "${rule.prefix}",
            },`
            : ""
        }${
          rule.transitions
            ? `
            transitions: [${rule.transitions
              .map(
                (t) => `
                {
                    days: ${t.days},
                    storageClass: "${t.storageClass}",
                }`
              )
              .join(",")}
            ],`
            : ""
        }${
          rule.expiration
            ? `
            expiration: {${
              rule.expiration.days
                ? `
                days: ${rule.expiration.days},`
                : ""
            }${
                rule.expiration.expiredObjectDeleteMarker
                  ? `
                expiredObjectDeleteMarker: true,`
                  : ""
              }
            },`
            : ""
        }
        }`
      )
      .join(",")}
    ],
});
`
      : ""
  }${
    config.logging?.enabled && config.logging.targetBucket
      ? `
// Configure access logging
new aws.s3.BucketLoggingV2("${config.bucketName}-logging", {
    bucket: ${sanitizedName}Bucket.id,
    targetBucket: "${config.logging.targetBucket}",
    targetPrefix: "${config.logging.targetPrefix || "logs/"}",
});
`
      : ""
  }${
    config.corsRules && config.corsRules.length > 0
      ? `
// Configure CORS
new aws.s3.BucketCorsConfigurationV2("${config.bucketName}-cors", {
    bucket: ${sanitizedName}Bucket.id,
    corsRules: [${config.corsRules
      .map(
        (rule) => `
        {
            allowedMethods: ${JSON.stringify(rule.allowedMethods)},
            allowedOrigins: ${JSON.stringify(rule.allowedOrigins)},${
          rule.allowedHeaders
            ? `
            allowedHeaders: ${JSON.stringify(rule.allowedHeaders)},`
            : ""
        }${
          rule.exposeHeaders
            ? `
            exposeHeaders: ${JSON.stringify(rule.exposeHeaders)},`
            : ""
        }${
          rule.maxAgeSeconds
            ? `
            maxAgeSeconds: ${rule.maxAgeSeconds},`
            : ""
        }
        }`
      )
      .join(",")}
    ],
});
`
      : ""
  }${
    config.website?.enabled
      ? `
// Configure static website hosting
new aws.s3.BucketWebsiteConfigurationV2("${config.bucketName}-website", {
    bucket: ${sanitizedName}Bucket.id,
    indexDocument: {
        suffix: "${config.website.indexDocument || "index.html"}",
    },${
      config.website.errorDocument
        ? `
    errorDocument: {
        key: "${config.website.errorDocument}",
    },`
        : ""
    }
});
`
      : ""
  }
// Export the bucket details
export const bucketName = ${sanitizedName}Bucket.id;
export const bucketArn = ${sanitizedName}Bucket.arn;
export const bucketDomainName = ${sanitizedName}Bucket.bucketDomainName;
export const bucketRegionalDomainName = ${sanitizedName}Bucket.bucketRegionalDomainName;
${
  config.website?.enabled
    ? `export const websiteEndpoint = ${sanitizedName}Bucket.websiteEndpoint;`
    : ""
}
`;
}
