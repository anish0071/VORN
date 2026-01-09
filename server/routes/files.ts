import express from 'express';
import { getMongoConnection } from '../../lib/mongo.js';
import { Run } from '../../lib/models/Run.js';
import { ListFilesQuerySchema, ErrorResponse } from '../../lib/utils/validation.js';

const router = express.Router();

/**
 * GET /api/files?limit=20
 * Retrieves list of recent processed files with minimal metadata
 */
router.get('/', async (req, res) => {
  try {
    const limitParam = req.query.limit as string || '20';
    const validated = ListFilesQuerySchema.parse({ limit: limitParam });
    const limit = parseInt(validated.limit as any, 10);

    // Connect to MongoDB
    await getMongoConnection();

    // Query recent runs (exclude full fileResult to reduce payload)
    const runs = await Run.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('filename createdAt totalRows complianceScore _id')
      .lean();

    // Map to FileListItem format
    const fileList = runs.map((run: any) => ({
      id: run._id.toString(),
      filename: run.filename,
      compliance_score: run.complianceScore,
      row_count: run.totalRows,
      processed_at: run.createdAt.toISOString(),
    }));

    res.json(fileList);
  } catch (error: any) {
    console.error('[API] /api/files error:', error.message);
    const response: ErrorResponse = {
      error: 'Failed to list files',
      message: error.message || 'Could not retrieve file list',
      status: 500,
    };
    res.status(500).json(response);
  }
});

export default router;



