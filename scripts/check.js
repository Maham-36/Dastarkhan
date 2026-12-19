import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

// Defense in depth. This catches common mistakes, not every possible secret.
const privatePattern =
  /sb_secret_[\w-]{10,}|-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|postgres(?:ql)?:\/\/[^\s/]+:[^\s/]+@|eyJ[\w-]{8,}\.[\w-]{10,}\.[\w-]{10,}|(?:gh[pousr]_|github_pat_)[a-zA-Z0-9_]{20,}|AKIA[0-9A-Z]{16}/;
const projectPattern =
  /sb_publishable_[\w-]{10,}|https:\/\/[a-z0-9-]{10,}\.supabase\.co\b|appgprj_[a-z0-9]{12,}|https:\/\/[\w.-]+\.chatgpt\.site/i;
function checkText(file, content, clean) {
  if (privatePattern.test(content) || (clean && projectPattern.test(content)))
    throw Error(
      "Potential credential or project identifier in " +
        file +
        ". Review it before publishing.",
    );
}
export function checkBundle(dir, clean) {
  function walk(path) {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const file = join(path, entry.name);
      if (entry.isDirectory()) {
        walk(file);
        continue;
      }
      if (
        !entry.isFile() ||
        !/^(?:index\.html|dastarkhan-(?:seal|wordmark)-[\w-]+\.svg|\d+\.webp|(?:newsreader-latin-(?:500-normal|500-italic|600-normal)|hind-latin-[4-7]00-normal)-[\w-]+\.woff2?|[\w-]+\.(?:css|js))$/.test(
          entry.name,
        )
      )
        throw Error("Unexpected deployment file: " + file);
      if (!/\.(webp|woff2?)$/.test(file))
        checkText(file, readFileSync(file, "utf8"), clean);
    }
  }
  walk(dir);
  console.log("Build files checked:", dir);
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  const files = git("ls-files", "-z").split("\0").filter(Boolean);
  if (!files.includes("package.json"))
    throw Error("Stage your intended files before the GitHub check.");
  for (const file of files) {
    if (
      !/^(?:\.env\.example|\.gitignore|\.gitattributes|vercel\.json|\.vercelignore|README\.md|SECURITY\.md|index\.html|package(?:-lock)?\.json|supabase\.sql|rules\.js|vite\.config\.js|public\/\d+\.webp|src\/dastarkhan-(?:seal|wordmark)\.svg|(?:src|scripts)\/[\w/-]+(?:\.test)?\.(?:jsx?|css))$/.test(
        file,
      )
    )
      throw Error("Unexpected tracked file: " + file);
    if (git("ls-files", "-s", "--", file).startsWith("120000"))
      throw Error("Do not publish symlinks: " + file);
    if (!file.endsWith(".webp")) {
      const staged = git("show", ":" + file);
      if (file === ".env.example" && /^\w+=.+$/m.test(staged))
        throw Error("Keep .env.example blank.");
      checkText(file, staged, true);
    }
  }
  console.log(
    "Checked",
    files.length,
    "staged/tracked files. Review the staged diff and Git history before pushing.",
  );
}
