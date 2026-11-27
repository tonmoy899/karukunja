"use client";
import { signOut } from "next-auth/react";
export const SignOutButton = ({ label }: { label: string }) => <button onClick={() => signOut({ callbackUrl: "/" })} className="text-sm underline">{label}</button>;
