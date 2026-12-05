import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

export function getS3Config() {
  const rawBucket = process.env.AWS_BUCKET_NAME;
  const region = process.env.AWS_REGION;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const domain = process.env.AWS_S3_DOMAIN;
  const explicitEndpoint = process.env.AWS_S3_ENDPOINT;

  if (!rawBucket || !region || !accessKeyId || !secretAccessKey) {
    return null;
  }

  const bucket = rawBucket.includes(':') ? rawBucket.split(':').pop() : rawBucket;
  const cleanDomainHost = domain ? domain.replace(/^https?:\/\//, '').split('/')[0] : '';
  const endpoint =
    explicitEndpoint ||
    (cleanDomainHost && !cleanDomainHost.includes('amazonaws.com')
      ? `https://${cleanDomainHost}`
      : undefined);

  return {
    bucket,
    region,
    accessKeyId,
    secretAccessKey,
    domain,
    endpoint,
  };
}

export async function uploadBufferToS3({ buffer, key, contentType }) {
  const cfg = getS3Config();
  if (!cfg) {
    throw new Error('S3 credentials not configured in .env');
  }

  const s3 = new S3Client({
    region: cfg.region,
    ...(cfg.endpoint ? { endpoint: cfg.endpoint, forcePathStyle: true } : {}),
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });

  await s3.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType || 'application/octet-stream',
      ACL: 'public-read',
    })
  );

  const baseUrl = cfg.domain
    ? (/^https?:\/\//i.test(cfg.domain) ? cfg.domain : `https://${cfg.domain}`).replace(/\/$/, '')
    : `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com`;

  return {
    url: `${baseUrl}/${key}`,
    key,
    storage: cfg.endpoint ? 'contabo_s3' : 'aws_s3',
  };
}
