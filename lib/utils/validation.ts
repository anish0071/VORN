import { z } from 'zod';

/**
 * API Request/Response validation schemas
 * Ensures type safety and prevents invalid data
 */

// Process file request
export const ProcessFileRequestSchema = z.object({
  csv_content: z
    .string()
    .min(1, 'CSV content cannot be empty')
    .max(1000000, 'CSV too large (max 1MB)'),
  filename: z.string().optional(),
});

export type ProcessFileRequest = z.infer<typeof ProcessFileRequestSchema>;

// Chat request
export const ChatRequestSchema = z.object({
  before: z.record(z.any()).optional(), // RowInput
  after: z.record(z.any()).optional(), // RowOutput
  fired_rules: z.array(z.string()),
  file_id: z.string().optional(),
  row_index: z.number().int().nonnegative().optional(),
});

export type ChatRequest = z.infer<typeof ChatRequestSchema>;

// List files query
export const ListFilesQuerySchema = z.object({
  limit: z
    .string()
    .transform((v) => parseInt(v, 10))
    .refine((v) => v > 0 && v <= 100, 'Limit must be 1-100')
    .optional()
    .default('20'),
});

export type ListFilesQuery = z.infer<typeof ListFilesQuerySchema>;

/**
 * Validate MongoDB ObjectId
 */
export const MongoIdSchema = z
  .string()
  .regex(/^[0-9a-f]{24}$/i, 'Invalid MongoDB ID');

/**
 * Generic error response
 */
export const ErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string().optional(),
  status: z.number(),
});

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
