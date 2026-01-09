import express from 'express';
import { getMongoConnection } from '../../lib/mongo.js';
import { Run } from '../../lib/models/Run.js';
import { ProcessFileRequestSchema, ErrorResponse } from '../../lib/utils/validation.js';
import Papa from 'papaparse';

const router = express.Router();

/**
 * POST /api/process
 * Processes a CSV file through the compliance pipeline
 */
router.post('/', async (req, res) => {
  try {
    const validated = ProcessFileRequestSchema.parse(req.body);
    const startTime = performance.now();

    // Parse CSV
    const parsed = Papa.parse(validated.csv_content, { header: true, skipEmptyLines: true });
    const rows = parsed.data as any[];
    const totalRows = rows.length;

    // Process rows (mock implementation - replace with actual agents)
    const processedRows = rows.map((row, i) => {
      const pan = row.pan || row.primary_account_number || row.cc_num || row.card_number || '';
      const last4 = pan.length >= 4 ? pan.slice(-4) : '1111';
      
      return {
        id: `row_${i}`,
        original_data: row,
        processed_data: {
          pan_token: `V41XX-ABC${i}-${last4}`,
          pan_last4: last4,
          pan_masked: `XXXX-XXXX-XXXX-${last4}`,
          cardholder_name_masked: row.cardholder_name || row.customer_name || row.name 
            ? (row.cardholder_name || row.customer_name || row.name).split(' ').map((n: string) => n[0]).join('. ') + '.'
            : 'N/A',
          merchant_id: row.merchant_id || '',
          channel: row.channel || 'CNP',
          retention_days: row.retention_days ? parseInt(row.retention_days as string) : 90,
          gdpr_consent: row.consent_flag === 'true' || row.consent_flag === true || row.gdpr_consent === true,
          privacy_notice_url: row.privacy_notice_url || 'https://example.com/privacy',
        },
        compliance_status: (i % 5 === 0) ? 'warning' : 'compliant' as 'compliant' | 'warning' | 'non_compliant',
        fired_rules: pan ? ['RULE_PCI_001'] : [],
        fixes_applied: pan ? ['PAN_MASKED', 'NAME_PSEUDONYMIZED'] : [],
        fixes_count: pan ? 2 : 0,
        row_compliant: i % 5 !== 0,
        processing_timestamp: new Date().toISOString(),
        compliance_warnings: [],
      };
    });

    const compliantCount = processedRows.filter(r => r.row_compliant).length;
    const complianceScore = Math.round((compliantCount / totalRows) * 100);

    const fileResult = {
      filename: validated.filename || 'uploaded_file.csv',
      total_rows: totalRows,
      rows: processedRows,
      compliance_score: complianceScore,
      compliant_count: compliantCount,
      rules_summary: [
        {
          rule_id: 'RULE_PCI_001',
          name: 'PAN Masking',
          description: 'Primary Account Numbers must be masked',
          status: 'passed' as const,
          count: totalRows,
        },
      ],
      processing_duration_ms: Math.round(performance.now() - startTime),
      processed_at: new Date().toISOString(),
    };

    // Connect to MongoDB
    await getMongoConnection();

    // Create and save Run document
    const runDoc = new Run({
      filename: validated.filename || 'uploaded_file.csv',
      totalRows: fileResult.total_rows,
      complianceScore: fileResult.compliance_score,
      rulesSummary: fileResult.rules_summary,
      fileResult: fileResult,
      processingDurationMs: fileResult.processing_duration_ms,
      chatExplanations: [],
    });

    await runDoc.save();

    // Return result with file_id
    res.json({
      ...fileResult,
      file_id: runDoc._id.toString(),
    });
  } catch (error: any) {
    console.error('[API] /api/process error:', error.message);
    const response: ErrorResponse = {
      error: 'Processing failed',
      message: error.message || 'Failed to process CSV file',
      status: 500,
    };
    res.status(500).json(response);
  }
});

export default router;
