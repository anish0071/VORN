import express from 'express';
import { getMongoConnection } from '../../lib/mongo.js';
import { Run } from '../../lib/models/Run.js';
import { MongoIdSchema, ErrorResponse } from '../../lib/utils/validation.js';
import { Types } from 'mongoose';

const router = express.Router();

/**
 * GET /api/files/:id
 * Retrieves full FileResult for a specific run by MongoDB ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId format
    const validated = MongoIdSchema.safeParse(id);
    if (!validated.success) {
      return res.status(400).json({
        error: 'Invalid file ID',
        status: 400,
      } as ErrorResponse);
    }

    // Connect to MongoDB
    await getMongoConnection();

    // Find run by ID
    const run = await Run.findById(new Types.ObjectId(id)).lean();

    if (!run) {
      return res.status(404).json({
        error: 'File not found',
        message: 'The requested file does not exist',
        status: 404,
      } as ErrorResponse);
    }

    // Return FileResult from the run (matching frontend expectation)
    const fileResult = (run as any).fileResult as any;
    res.json({
      file_id: (run as any)._id.toString(),
      filename: fileResult.filename || (run as any).filename,
      rows: fileResult.rows || [],
      compliance_score: fileResult.compliance_score || (run as any).complianceScore,
      rules_summary: fileResult.rules_summary || (run as any).rulesSummary || [],
      processed_at: (run as any).createdAt.toISOString(),
      total_rows: fileResult.total_rows || (run as any).totalRows,
      compliant_count: fileResult.compliant_count || (fileResult.rows || []).filter((r: any) => r.row_compliant !== false).length,
    });
  } catch (error: any) {
    console.error('[API] /api/files/:id error:', error.message);
    const response: ErrorResponse = {
      error: 'Failed to retrieve file',
      message: error.message || 'Could not load file results',
      status: 500,
    };
    res.status(500).json(response);
  }
});

/**
 * DELETE /api/files/:id
 * Allows users to delete old runs
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId format
    const validated = MongoIdSchema.safeParse(id);
    if (!validated.success) {
      return res.status(400).json({
        error: 'Invalid file ID',
        status: 400,
      } as ErrorResponse);
    }

    // Connect to MongoDB
    await getMongoConnection();

    // Delete run by ID
    const result = await Run.findByIdAndDelete(new Types.ObjectId(id));

    if (!result) {
      return res.status(404).json({
        error: 'File not found',
        message: 'The requested file does not exist',
        status: 404,
      } as ErrorResponse);
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('[API] /api/files/:id DELETE error:', error.message);
    const response: ErrorResponse = {
      error: 'Failed to delete file',
      message: error.message || 'Could not delete the file',
      status: 500,
    };
    res.status(500).json(response);
  }
});

export default router;
