import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";

function getSpacesConfig() {
  const key = process.env.DO_SPACES_KEY;
  const secret = process.env.DO_SPACES_SECRET;
  const bucket = process.env.DO_SPACES_BUCKET;
  const endpoint = process.env.DO_SPACES_ENDPOINT;
  const region = process.env.DO_SPACES_REGION ?? "sgp1";
  const cdnUrl = process.env.DO_SPACES_CDN_URL;

  if (!key || !secret || !bucket || !endpoint || !cdnUrl) {
    throw new Error("DigitalOcean Spaces environment variables are not configured");
  }

  return { key, secret, bucket, endpoint, region, cdnUrl };
}

let s3Client: S3Client | null = null;

function getS3Client() {
  if (s3Client) return s3Client;

  const { key, secret, endpoint, region } = getSpacesConfig();
  s3Client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId: key, secretAccessKey: secret },
    forcePathStyle: false,
  });

  return s3Client;
}

function sanitizeFilename(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const PREPARED_WIDTHS = [640, 1080, 1920] as const;

async function putObject(key: string, body: Buffer, contentType: string) {
  const { bucket, cdnUrl } = getSpacesConfig();

  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      ACL: "public-read",
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  return `${cdnUrl.replace(/\/$/, "")}/${key}`;
}

export async function uploadToSpaces(
  file: File,
  folder = "shop-13/uploads",
): Promise<string> {
  const timestamp = Date.now();
  const originalName = sanitizeFilename(file.name || "upload.jpg");

  if (file.type === "image/gif" || file.type === "image/svg+xml") {
    const key = `${folder}/${timestamp}-${originalName}`;
    return putObject(key, Buffer.from(await file.arrayBuffer()), file.type);
  }

  const input = Buffer.from(await file.arrayBuffer());
  const stem = sanitizeFilename(originalName.replace(/\.[^.]+$/, "") || "upload");
  const encoded = await Promise.all(
    PREPARED_WIDTHS.map(async (width) => ({
      width,
      body: await sharp(input)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer(),
    })),
  );

  await Promise.all(
    encoded.map(({ width, body }) =>
      putObject(`${folder}/${timestamp}-${stem}.opt-${width}.webp`, body, "image/webp"),
    ),
  );

  const largest = encoded.reduce((current, item) => (item.width > current.width ? item : current));
  return putObject(`${folder}/${timestamp}-${stem}.opt.webp`, largest.body, "image/webp");
}
