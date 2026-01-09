import { NextRequest, NextResponse } from 'next/server';
import { getMongoConnection } from '@/lib/mongo';
import { Run } from '@/lib/models/Run';
import { MongoIdSchema, ErrorResponse } from '@/lib/utils/validation';
import { Types } from 'mongoose';

/**
 * GET /api/files/:id
 *
 * Retrieves full FileResult for a specific run by MongoDB ID.
 * Used to reload results on the results page or share via URL.
 *
 * Response: FileResult (rows + metadata)
 */

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Validate MongoDB ObjectId format
    const validated = MongoIdSchema.safeParse(id);
    if (!validated.success) {
      return NextResponse.json(
        { error: 'Invalid file ID', status: 400 } as ErrorResponse,
        { status: 400 }
      );
    }

    // Connect to MongoDB
    await getMongoConnection();

    // Find run by ID
    const run = await Run.findById(new Types.ObjectId(id)).lean();

    if (!run) {
      return NextResponse.json(
        {
          error: 'File not found',
          message: 'The requested file does not exist',
          status: 404,
        } as ErrorResponse,
        { status: 404 }
      );
    }

    // Return FileResult from the run
    return NextResponse.json(
      {
        ...run.fileResult,
        file_id: run._id.toString(),
        chatHistory: run.chatExplanations || [],
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[API] /api/files/:id error:', error);

    const response: ErrorResponse = {
      error: 'Failed to retrieve file',
      message: 'Could not load file results',
      status: 500,
    };

    return NextResponse.json(response, { status: 500 });
  }
}

/**
 * DELETE /api/files/:id (optional)
 * Allows users to delete old runs
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Validate MongoDB ObjectId format
    const validated = MongoIdSchema.safeParse(id);
    if (!validated.success) {
      return NextResponse.json(
        { error: 'Invalid file ID', status: 400 } as ErrorResponse,
        { status: 400 }
      );
    }

    // Connect to MongoDB
    await getMongoConnection();

    // Delete run by ID
    const result = await Run.findByIdAndDelete(new Types.ObjectId(id));

    if (!result) {
      return NextResponse.json(
        {
          error: 'File not found',
          message: 'The requested file does not exist',
          status: 404,
        } as ErrorResponse,
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('[API] /api/files/:id DELETE error:', error);

    const response: ErrorResponse = {
      error: 'Failed to delete file',
      message: 'Could not delete the file',
      status: 500,
    };

    return NextResponse.json(response, { status: 500 });
  }
}

/**
 * OPTIONS /api/files/:id
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Methods': 'GET, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
