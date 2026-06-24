/**
 * ytnovel — Trigger.dev Project Configuration
 *
 * This file configures the Trigger.dev project for the ytnovel AI pipeline.
 * The pipeline runs for 6–15 minutes per job, far exceeding Vercel's 300s limit.
 * Trigger.dev guarantees execution completion regardless of serverless timeouts.
 */

import { defineConfig } from "@trigger.dev/sdk/v3";

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF ?? "ytnovel-prod",
  runtime: "node",
  logLevel: "info",

  // Global retry policy for all tasks
  retries: {
    enabledInDev: true,
    default: {
      maxAttempts: 3,
      factor: 2,
      minTimeoutInMs: 2000,
      maxTimeoutInMs: 30000,
      randomize: true,
    },
  },

  // All Trigger.dev tasks live in src/trigger/
  dirs: ["./src/trigger"],

  // Machine configuration — standard compute for AI inference calls
  machine: {
    preset: "large-1x",
  },
});
