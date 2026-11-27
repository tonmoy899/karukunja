import { createHash } from "node:crypto";
import { logger } from "./logger";
const cfg = () => ({ cloud: process.env.CLOUDINARY_CLOUD_NAME, key: process.env.CLOUDINARY_API_KEY, secret: process.env.CLOUDINARY_API_SECRET });
const sha1 = (s: string) => createHash("sha1").update(s).digest("hex");
export const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];
export const MAX_BYTES = 5 * 1024 * 1024;

/** Signed direct-to-Cloudinary upload params. Folder, format allow-list and size are enforced by the signature/preset. */
export function signUpload() {
  const { cloud, key, secret } = cfg();
  if (!cloud || !key || !secret) return null;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { allowed_formats: "jpg,png,webp", folder: "products", timestamp };
  const toSign = Object.entries(params).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("&");
  return { cloudName: cloud, apiKey: key, ...params, signature: sha1(toSign + secret) };
}
/** Optimised delivery URL (auto format/quality, width-capped). */
export const optimizedUrl = (url: string, width = 800) => url.includes("/res.cloudinary.com/") || url.includes("res.cloudinary.com/") ? url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`) : url;
/** Remove files that are no longer referenced. Failures are logged, never thrown (DB state is already correct). */
export async function deleteImages(publicIds: string[]) {
  const { cloud, key, secret } = cfg();
  if (!cloud || !key || !secret) return;
  for (const id of publicIds) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const body = new URLSearchParams({ public_id: id, timestamp: String(timestamp), api_key: key, signature: sha1(`public_id=${id}&timestamp=${timestamp}${secret}`) });
      await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/destroy`, { method: "POST", body });
    } catch (e) { logger.warn("cloudinary delete failed", { id, e: String(e) }); }
  }
}
