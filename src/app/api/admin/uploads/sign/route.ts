import { route, ok } from "@/lib/api";
import { requireStaff } from "@/lib/guards";
import { signUpload, ALLOWED_MIME, MAX_BYTES } from "@/lib/storage";
import { AppError } from "@/lib/errors";
export const POST = route(async () => {
  await requireStaff(); const s = signUpload();
  if (!s) throw new AppError("STORAGE_NOT_CONFIGURED", "Image storage (Cloudinary) is not configured", 503);
  return ok({ ...s, allowedMime: ALLOWED_MIME, maxBytes: MAX_BYTES });
});
