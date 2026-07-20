import crypto from "node:crypto";
import { env } from "@/lib/env";
export function stableHash(value:string):string { return crypto.createHmac("sha256",env.sessionSecret||"development-only").update(value).digest("hex"); }
export function safePasswordEqual(candidate:string):boolean { if(env.adminPassword.length<8||candidate.length<1)return false; const a=crypto.createHash("sha256").update(candidate).digest(); const b=crypto.createHash("sha256").update(env.adminPassword).digest(); return crypto.timingSafeEqual(a,b); }
