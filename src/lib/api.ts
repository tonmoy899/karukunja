import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./errors";
import { logger } from "./logger";

export const ok = <T,>(data: T, status = 200) => NextResponse.json({ ok: true, data }, { status });

/** Wraps a route handler: consistent error shape, no stack traces or internals leaked. */
export function route<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A): Promise<Response> => {
    try { return await fn(...a); }
    catch (e) {
      if (e instanceof ZodError)
        return NextResponse.json({ ok: false, error: { code: "VALIDATION", message: "Invalid input", fields: e.flatten().fieldErrors } }, { status: 422 });
      if (e instanceof AppError)
        return NextResponse.json({ ok: false, error: { code: e.code, message: e.message } }, { status: e.status });
      logger.error("unhandled", { err: e instanceof Error ? e.message : String(e) });
      return NextResponse.json({ ok: false, error: { code: "INTERNAL", message: "Something went wrong" } }, { status: 500 });
    }
  };
}
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
