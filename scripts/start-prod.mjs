import { execFileSync, spawn } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const dbUrl = process.env.DATABASE_URL || "file:./prisma/dev.db";
process.env.DATABASE_URL = dbUrl;

const isPostgres =
  dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");
const schema = isPostgres
  ? "prisma/schema.postgres.prisma"
  : "prisma/schema.prisma";

const isWin = process.platform === "win32";

console.log(`[zerang] Ensuring database schema (${schema})...`);
execFileSync("npx", ["prisma", "db", "push", `--schema=${schema}`, "--skip-generate"], {
  stdio: "inherit",
  shell: isWin,
});

const prisma = new PrismaClient();
try {
  const userCount = await prisma.user.count();
  if (userCount === 0) {
    console.log("[zerang] Empty database detected; running demo seed...");
    execFileSync("npm", ["run", "db:seed"], { stdio: "inherit", shell: isWin });
  } else {
    console.log(`[zerang] Database ready (${userCount} users).`);
  }
} finally {
  await prisma.$disconnect();
}

const port = process.env.PORT || "3000";
const host = process.env.BIND_HOST || "0.0.0.0";
console.log(`[zerang] Starting Next.js production server on ${host}:${port}`);

const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", host, "-p", port],
  { stdio: "inherit", env: process.env },
);

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
