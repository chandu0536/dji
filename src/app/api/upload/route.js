import { NextResponse } from 'next/server';
import { getS3Config, uploadBufferToS3 } from '../../../lib/s3';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const folder = String(formData.get('folder') || 'uploads').replace(/[^a-z0-9_-]/gi, '');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'File is required' }, { status: 400 });
    }

    if (!getS3Config()) {
      return NextResponse.json(
        { error: 'S3 credentials not configured in .env' },
        { status: 500 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const safeName = (file.name || 'file.png').replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `digitweets/${folder}/${Date.now()}-${safeName}`;

    const result = await uploadBufferToS3({
      buffer,
      key,
      contentType: file.type || 'application/octet-stream',
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to upload to S3' },
      { status: 500 }
    );
  }
}
