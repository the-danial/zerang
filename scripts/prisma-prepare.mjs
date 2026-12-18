import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const dbUrl = process.env.DATABASE_URL || "";
const isPostgres =
  dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");
const schema = isPostgres
  ? "prisma/schema.postgres.prisma"
  : "prisma/schema.prisma";

const generatedSchemaPath = path.join(
  process.cwd(),
  "node_modules",
  ".prisma",
  "client",
  "schema.prisma",
);
const generatedIndexPath = path.join(
  process.cwd(),
  "node_modules",
  ".prisma",
  "client",
  "index.js",
);

const expectedProvider = isPostgres ? "postgresql" : "sqlite";
if (fs.existsSync(generatedIndexPath) && fs.existsSync(generatedSchemaPath)) {
  const current = fs.readFileSync(generatedSchemaPath, "utf8");
  if (current.includes(`provider = "${expectedProvider}"`)) {
    console.log(`[zerang] Prisma Client already configured for ${expectedProvider}`);
    process.exit(0);
  }
}

console.log(`[zerang] Generating Prisma Client using ${schema}`);
execFileSync("npx", ["prisma", "generate", `--schema=${schema}`], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
