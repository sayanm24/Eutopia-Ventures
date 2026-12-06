// Lets `node --test` run our TypeScript modules: resolves "@/x" to the repo root and adds ".ts".
import { existsSync } from "node:fs";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolvePath(dirname(fileURLToPath(import.meta.url)), "..");

export async function resolve(specifier, context, next) {
  let target = null;
  if (specifier.startsWith("@/")) target = resolvePath(root, specifier.slice(2));
  else if (specifier.startsWith(".") && context.parentURL?.endsWith(".ts")) target = resolvePath(dirname(fileURLToPath(context.parentURL)), specifier);
  if (target && !/\.[cm]?[jt]sx?$/.test(target)) {
    for (const ext of [".ts", ".tsx", "/index.ts"]) {
      if (existsSync(target + ext)) return next(pathToFileURL(target + ext).href, context);
    }
  }
  if (target) return next(pathToFileURL(target).href, context);
  return next(specifier, context);
}
