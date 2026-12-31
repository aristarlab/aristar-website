// node --test에서 Next.js 전용 import를 풀어 준다: "@/..." 경로, 확장자 생략, server-only.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = pathToFileURL(`${process.cwd()}/`);

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return next("data:text/javascript,", context);
    if (specifier === "next/server") return next("next/server.js", context);
    if (specifier.startsWith("@/") || specifier.startsWith(".")) {
      const url = specifier.startsWith("@/")
        ? new URL(specifier.slice(2), root)
        : new URL(specifier, context.parentURL);
      for (const suffix of [".ts", "/index.ts"]) {
        const candidate = new URL(url.href + suffix);
        if (candidate.protocol === "file:" && existsSync(fileURLToPath(candidate)))
          return next(candidate.href, context);
      }
    }
    return next(specifier, context);
  },
});
