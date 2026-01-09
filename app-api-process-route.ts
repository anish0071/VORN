import { NextRequest, NextResponse } from 'next/server';
import { getMongoConnection } from '@/lib/mongo';
import { Run } from '@/lib/models/Run';
import {
  ProcessFileRequestSchema,
  ErrorResponse,
} from '@/lib/utils/validation';
import { Types } from 'mongoose';

/**
 * POST /api/process
 *
 * Processes a CSV file through the compliance pipeline:
 * 1. ParserAgent: Parse CSV → RowInput[]
 * 2. RuleEngineAgent: Apply rules → RowOutput[]
 * 3. ComplianceAgent: Calculate score + summary
 * 4. MongoDB: Save Run document
 *
 * Request: { csv_content: string, filename?: string }
 * Response: { ...FileResult, file_id: string }
 */

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const validated = ProcessFileRequestSchema.parse(body);

    // TODO: Integrate with your PipelineManager
    // const pipeline = new PipelineManager(
    //   new ParserAgent(),
    //   new PanAgent(),
    //   new PiiAgent(),
    //   new RuleEngineAgent(rules, panAgent, piiAgent),
    //   new ComplianceAgent()
    // );
    // const fileResult = await pipeline.processCsv(
    //   validated.csv_content,
    //   validated.filename
    // );

    // FOR NOW: Use mock data (replace with actual pipeline)
    const fileResult = {
      filename: validated.filename || 'uploaded_file.csv',
      total_rows: 100,
      rows: Array(10)
        .fill(0)
        .map((_, i) => ({
          id: `row_${i}`,
          pan_token: `V41XX-ABC${i}-1111`,
          pan_last4: '1111',
          pan_masked: 'XXXX-XXXX-XXXX-1111',
          cardholder_name_masked: 'J. Doe',
          retention_days: 90,
          gdpr_consent: true,
          privacy_notice_url: 'https://example.com/privacy',
          fired_rules: ['RULE_PCI_001'],
          fixes_applied: ['PAN_MASKED', 'NAME_PSEUDONYMIZED'],
          row_compliant: true,
          processing_timestamp: new Date().toISOString(),
          compliance_warnings: [],
        })),
      compliance_score: 98,
      rules_summary: [
        {
          rule_id: 'RULE_PCI_001',
          name: 'PAN Masking',
          description: 'Primary Account Numbers must be masked',
          status: 'passed',
          affected_rows: 100,
        },
      ],
      processing_duration_ms: 245,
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
    return NextResponse.json(
      {
        ...fileResult,
        file_id: runDoc._id.toString(),
      },
      { status: 200 }
    );
  } catch (error) {
    // Log error (without PII)
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    console.error('[API] /api/process error:', errorMessage);

    // Generic error response (no stack traces)
    const response: ErrorResponse = {
      error: 'Processing failed',
      message: 'Failed to process CSV file',
      status: 500,
    };

    return NextResponse.json(response, { status: 500 });
  }
}

/**
 * OPTIONS /api/process
 * CORS preflight
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
