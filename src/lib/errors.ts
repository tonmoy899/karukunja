export class AppError extends Error {
  constructor(public code: string, message: string, public status = 400, public details?: unknown) { super(message); }
}
export const notFound = (what = "Resource") => new AppError("NOT_FOUND", `${what} not found`, 404);
export const unauthorized = () => new AppError("UNAUTHORIZED", "Please sign in", 401);
export const forbidden = () => new AppError("FORBIDDEN", "You do not have permission", 403);
export const conflict = (m: string) => new AppError("CONFLICT", m, 409);
