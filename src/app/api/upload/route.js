import { NextResponse } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const folder = String(formData.get('folder') || 'uploads').replace(/[^a-z0-9_-]/gi, '');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'File is required' }, { status: 400 });
    }

    const rawBucket = process.env.AWS_BUCKET_NAME;
    const region = process.env.AWS_REGION;
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
    const domain = process.env.AWS_S3_DOMAIN;
    const explicitEndpoint = process.env.AWS_S3_ENDPOINT;

    if (!rawBucket || !region || !accessKeyId || !secretAccessKey) {
      return NextResponse.json(
        { error: 'S3 credentials not configured in .env' },
        { status: 500 }
      );
    }

    const bucket = rawBucket.includes(':') ? rawBucket.split(':').pop() : rawBucket;
    const cleanDomainHost = domain ? domain.replace(/^https?:\/\//, '').split('/')[0] : '';
    const endpoint =
      explicitEndpoint ||
      (cleanDomainHost && !cleanDomainHost.includes('amazonaws.com')
        ? `https://${cleanDomainHost}`
        : undefined);

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const safeName = (file.name || 'file.png').replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `digitweets/${folder}/${Date.now()}-${safeName}`;

    const s3 = new S3Client({
      region,
      ...(endpoint ? { endpoint, forcePathStyle: true } : {}),
      credentials: { accessKeyId, secretAccessKey },
    });

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: file.type || 'application/octet-stream',
        ACL: 'public-read',
      })
    );

    const baseUrl = domain
      ? (/^https?:\/\//i.test(domain) ? domain : `https://${domain}`).replace(/\/$/, '')
      : `https://${bucket}.s3.${region}.amazonaws.com`;

    return NextResponse.json({
      url: `${baseUrl}/${key}`,
      key,
      storage: endpoint ? 'contabo_s3' : 'aws_s3',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to upload to S3' },
      { status: 500 }
    );
  }
}
