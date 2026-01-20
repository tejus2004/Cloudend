/**
 * Validation utilities for input sanitization and validation
 */

import { z } from "zod";

/**
 * Common validation schemas
 */
export const CommonSchemas = {
  uuid: z.string().uuid(),
  email: z.string().email(),
  url: z.string().url(),
  positiveNumber: z.number().positive(),
  nonEmptyString: z.string().min(1),
  awsRegion: z.string().regex(/^[a-z]{2}-[a-z]+-\d{1}$/),
};

/**
 * Sanitize user input to prevent injection attacks
 */
export function sanitizeString(input: string): string {
  return input.trim().replace(/[<>]/g, "");
}

/**
 * Validate AWS credentials format
 */
export function validateAwsCredentials(
  accessKeyId: string,
  secretAccessKey: string
): { valid: boolean; error?: string } {
  if (!accessKeyId || accessKeyId.length < 16 || accessKeyId.length > 128) {
    return {
      valid: false,
      error: "Access Key ID must be between 16 and 128 characters",
    };
  }

  if (
    !secretAccessKey ||
    secretAccessKey.length < 16 ||
    secretAccessKey.length > 128
  ) {
    return {
      valid: false,
      error: "Secret Access Key must be between 16 and 128 characters",
    };
  }

  return { valid: true };
}

/**
 * Validate Pulumi code for potential security issues
 */
export function validatePulumiCode(code: string): {
  valid: boolean;
  error?: string;
} {
  // Check for potentially dangerous patterns
  const dangerousPatterns = [
    /eval\(/i,
    /exec\(/i,
    /spawn\(/i,
    /child_process/i,
    /fs\.unlink/i,
    /fs\.rm/i,
    /process\.exit/i,
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(code)) {
      return {
        valid: false,
        error: `Code contains potentially dangerous pattern: ${pattern.source}`,
      };
    }
  }

  // Check code length
  if (code.length > 50_000) {
    return {
      valid: false,
      error: "Code exceeds maximum length of 50,000 characters",
    };
  }

  return { valid: true };
}
