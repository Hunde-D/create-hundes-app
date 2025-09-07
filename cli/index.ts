#!/usr/bin/env node

import * as p from "@clack/prompts";
import chalk from "chalk";
import chalkAnimation from "chalk-animation";
import type { PackageManager } from "./types.js";
import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { execa } from "execa";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function welcome() {
  const rainbow = chalkAnimation.rainbow("🚀 Welcome to create-hunde-d!");
  await sleep(1000);
  rainbow.stop();
}

function getPackageManager(): PackageManager {
  const userAgent = process.env.npm_config_user_agent || "";
  if (userAgent.startsWith("pnpm")) return "pnpm";
  if (userAgent.startsWith("yarn")) return "yarn";
  return "npm";
}

const main = async () => {
  await welcome();

  const framework = await p.select({
    message: "Choose your framework:",
    options: [
      { value: "next", label: "Next.js" },
      { value: "react", label: "React Router" },
    ],
    initialValue: "next",
  });

  if (p.isCancel(framework)) process.exit(0);

  const includeTRPC = await p.confirm({
    message: "Include tRPC in the project?",
    initialValue: false,
  });

  if (p.isCancel(includeTRPC)) process.exit(0);

  const includeShadcn = await p.confirm({
    message: "Include shadcn/ui?",
    initialValue: false,
  });

  if (p.isCancel(includeShadcn)) process.exit(0);

  const installDeps = await p.confirm({
    message: "Install dependencies after setup?",
    initialValue: true,
  });

  if (p.isCancel(installDeps)) process.exit(0);

  const initialCommit = await p.confirm({
    message: "Create initial git commit?",
    initialValue: true,
  });

  if (p.isCancel(initialCommit)) process.exit(0);

  const projectName = await p.text({
    message: "Project name:",
    placeholder: "my-app",
    validate: (v) => (!v ? "Project name required" : undefined),
  });

  if (p.isCancel(projectName)) process.exit(0);

  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);

  // Select template
  const templateName = framework + (includeTRPC ? "-trpc" : "");
  const cwd = process.cwd();
  const targetDir = path.join(cwd, projectName);

  const templateDir = join(__dirname, "../templates", templateName);

  await fs.copy(templateDir, targetDir);

  p.outro(`${chalk.green("✔")} Project created in ${chalk.cyan(projectName)}`);

  const pm = getPackageManager();

  if (installDeps) {
    p.note(`Installing dependencies with ${pm}...`);
    if (pm === "yarn") {
      await execa("yarn", [], { cwd: targetDir, stdio: "inherit" });
    } else {
      await execa(pm, ["install"], { cwd: targetDir, stdio: "inherit" });
    }
  }

  if (includeShadcn) {
    p.note("Adding shadcn/ui...");
    await execa("npx", ["shadcn-ui@latest", "init"], {
      cwd: targetDir,
      stdio: "inherit",
    });
  }

  if (initialCommit) {
    await execa("git", ["init"], { cwd: targetDir });
    await execa("git", ["add", "."], { cwd: targetDir });
    await execa("git", ["commit", "-m", "Initial commit"], { cwd: targetDir });
    p.note("Initial commit created.");
  }

  const runDev =
    pm === "npm" ? "npm run dev" : pm === "pnpm" ? "pnpm dev" : "yarn dev";

  p.outro(
    `${chalk.green("🎉 Success!")} Run ${chalk.cyan(
      `cd ${projectName} && ${runDev}`
    )}`
  );
};

main().catch((err) => {
  console.error(chalk.red("Error:"), err);
  process.exit(1);
});
