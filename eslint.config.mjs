import { type FlatConfig } from "@typescript-eslint/utils/ts-eslint";

const config: FlatConfig.ConfigArray = [
  {
    ignores: [".next/**", "node_modules/**", "coverage/**", "out/**"],
  },
  // TypeScript + Next.js recommended rules applied via next/eslint-plugin-next
];

export default config;
