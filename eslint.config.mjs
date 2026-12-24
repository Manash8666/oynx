// @ts-check

/** @type {import('eslint').Linter.Config[]} */
export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/build/**",
      "**/out/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/.vercel/**",
      "**/.onyx/**",
      "**/coverage/**",
      "test-results/**",
      "playwright-report/**",
      "website/public/download/**",
      "website/public/templates/**",
      "website/assets/**",
      "assets/**",
    ],
  },
  {
    files: ["src/**/*.{ts,tsx,js,jsx}", "scripts/**/*.{ts,js}", "tests/**/*.{ts,js}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
    },
    rules: {
      "no-debugger": "error",
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-duplicate-case": "error",
      "no-unreachable": "error",
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      eqeqeq: ["warn", "smart"],
      "prefer-const": "warn",
    },
  },
]
