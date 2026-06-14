import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const R2_ENDPOINT = process.env.R2_ENDPOINT;
const R2_ACCESS_KEY = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET = process.env.R2_BUCKET || "chat-attachments";
const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL;

let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!s3Client) {
    if (!R2_ENDPOINT || !R2_ACCESS_KEY || !R2_SECRET_KEY) {
      // Fall back to Supabase Storage if R2 isn't configured yet
      throw new Error("R2 not configured");
    }
    s3Client = new S3Client({
      region: "auto",
      endpoint: R2_ENDPOINT,
      credentials: {
        accessKeyId: R2_ACCESS_KEY,
        secretAccessKey: R2_SECRET_KEY,
      },
    });
  }
  return s3Client;
}

export async function uploadAttachment(data: {
  base64: string;
  fileName: string;
  contentType: string;
}): Promise<{ url: string; type: string }> {
  const key = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  try {
    const client = getS3Client();
    const buffer = Buffer.from(data.base64, "base64");

    await client.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: data.contentType,
      }),
    );

    const url = R2_PUBLIC_URL
      ? `${R2_PUBLIC_URL}/${key}`
      : `${R2_ENDPOINT}/${R2_BUCKET}/${key}`;

    return { url, type: data.contentType };
  } catch (err: any) {
    // If R2 fails (not configured), throw a clear error
    if (err.message === "R2 not configured") {
      throw new Error(
        "File upload is not configured yet. Set up R2 credentials in Cloudflare dashboard:\n" +
        "  R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_URL"
      );
    }
    throw err;
  }
}
