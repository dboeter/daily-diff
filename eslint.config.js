import js from "@eslint/js";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier";

export default tseslint.config(
  // .claude/skills holds third-party skills installed by `npx skills`; edits there are lost on update.
  { ignores: ["node_modules", "dist", ".claude/skills"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  eslintConfigPrettier,
  {
    rules: {
      // Allow console.log/error — this is a CLI script
      "no-console": "off",
      // Ignore intentionally unused vars prefixed with _
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      // Don't require explicit return types everywhere — TypeScript infers them
      "@typescript-eslint/explicit-function-return-type": "off",
      // Allow non-null assertions where we know data exists
      "@typescript-eslint/no-non-null-assertion": "off",
      // Functions that were over the limit when the rule was added are counted per file in
      // eslint-suppressions.json. Lower those counts; never raise them.
      complexity: ["error", 20],
    },
  },
);
