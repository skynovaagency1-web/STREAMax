import "server-only";
import { AwsClient } from "aws4fetch";

/**
 * Cloudflare R2 helpers.
 * - `mediaBucket()` is the Worker binding MEDIA (bucket davimax-media), used for small server-side writes.
 * - `presign()` signs S3-API URLs so the browser uploads straight to R2 and listeners stream straight
 *   from R2: big files never pass through the Worker (no 100 MB body limit, no memory use).
 * Presigning needs the R2 API token secrets R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY
 * (docs/r2-media.md). Without them both helpers report "not configured" and callers fall back.
 */

/** Minimal shape of the R2 binding, so this builds without the workers types. */
export interface R2Bucket {
  put(key: string, value: ReadableStream | ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  head(key: string): Promise<{ size: number } | null>;
  get(key: string, options?: { range?: { offset: number; length?: number } | { suffix: number } }): Promise<R2Object | null>;
}

export interface R2Object {
  size: number;
  httpEtag: string;
  httpMetadata?: { contentType?: string };
  body: ReadableStream;
}

export async function mediaBucket(): Promise<R2Bucket | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    return ((env as Record<string, unknown>).MEDIA as R2Bucket | undefined) ?? null;
  } catch {
    return null;
  }
}

const bucketName = () => process.env.R2_BUCKET || "davimax-media";

function client(): { aws: AwsClient; base: string } | null {
  const account = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!account || !accessKeyId || !secretAccessKey) return null;
  return {
    aws: new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" }),
    base: `https://${account}.r2.cloudflarestorage.com/${bucketName()}`,
  };
}

export const presignEnabled = () => client() !== null;

const encodeKey = (key: string) => key.split("/").map(encodeURIComponent).join("/");

/** A signed URL for one object. PUT URLs bind the content type, so the browser must send the same header. */
export async function presign(method: "PUT" | "GET" | "HEAD", key: string, opts: { expires?: number; contentType?: string } = {}): Promise<string | null> {
  const c = client();
  if (!c) return null;
  const url = new URL(`${c.base}/${encodeKey(key)}`);
  url.searchParams.set("X-Amz-Expires", String(opts.expires ?? 3600));
  const headers: Record<string, string> = opts.contentType ? { "content-type": opts.contentType } : {};
  const signed = await c.aws.sign(new Request(url, { method, headers }), { aws: { signQuery: true } });
  return signed.url;
}

/** Size of a stored object, or null when it is missing or R2 is not configured. */
export async function objectSize(key: string): Promise<number | null> {
  const r2 = await mediaBucket();
  if (r2) {
    const h = await r2.head(key).catch(() => null);
    return h ? h.size : null;
  }
  const url = await presign("HEAD", key, { expires: 60 });
  if (!url) return null;
  const res = await fetch(url, { method: "HEAD" }).catch(() => null);
  return res?.ok ? Number(res.headers.get("content-length") ?? 0) : null;
}
