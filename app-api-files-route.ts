import { NextRequest, NextResponse } from 'next/server';
import { getMongoConnection } from '@/lib/mongo';
import { Run } from '@/lib/models/Run';
import { ListFilesQuerySchema, ErrorResponse } from '@/lib/utils/validation';

/**
 * GET /api/files?limit=20
 *
 * Retrieves list of recent processed files with minimal metadata
 * for the FileList dropdown UI.
 *
 * Response: FileListItem[]
 */

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limitParam = searchParams.get('limit') || '20';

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

    return NextResponse.json(fileList, { status: 200 });
  } catch (error) {
    console.error('[API] /api/files error:', error);

    const response: ErrorResponse = {
      error: 'Failed to list files',
      message: 'Could not retrieve file list',
      status: 500,
    };

    return NextResponse.json(response, { status: 500 });
  }
}

/**
 * OPTIONS /api/files
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
