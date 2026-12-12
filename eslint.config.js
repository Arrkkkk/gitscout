//  @ts-check

import { existsSync, readdirSync } from "node:fs"

import { tanstackConfig } from "@tanstack/eslint-config"
import pluginRouter from "@tanstack/eslint-plugin-router"
import reactHooks from "eslint-plugin-react-hooks"

const PARENT_IMPORT = {
  group: ["../*"],
  message: "Use a path alias (@/...) instead of a parent-relative import."
}

// One-way imports: shared folders, then features, then routes.
const SHARED_FILES = [
  "src/{api,server,components,config,constants,helpers,hooks,i18n,lib,providers,schemas,stores,styles,test,types}/**/*.{ts,tsx}",
  "src/env.ts"
]
const SHARED_IMPORT = {
  group: ["@/features/*", "@/routes/*"],
  message: "Shared folders must not import features or routes, so a feature can be deleted safely."
}
const ROUTE_IMPORT = {
  group: ["@/routes/*"],
  message: "Features must not import routes. Compose features at the route level."
}

// Feature boundaries: a feature may import itself, never another feature.
const featuresDir = new URL("./src/features", import.meta.url)
const features = existsSync(featuresDir)
  ? readdirSync(featuresDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : []

const boundaries = [
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [PARENT_IMPORT] }] }
  },
  ...features.map((feature) => ({
    files: [`src/features/${feature}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            PARENT_IMPORT,
            ROUTE_IMPORT,
            {
              group: ["@/features/*", `!@/features/${feature}`, `!@/features/${feature}/**`],
              message:
                "Features must not import each other. Move shared code to src/ (components, lib, hooks, ...)."
            }
          ]
        }
      ]
    }
  })),
  {
    files: SHARED_FILES,
    rules: { "no-restricted-imports": ["error", { patterns: [PARENT_IMPORT, SHARED_IMPORT] }] }
  },
  // Suite-wide checks (every page's search keys, say) read several features, like a route does.
  {
    files: ["src/test/**/*.test.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [PARENT_IMPORT, ROUTE_IMPORT] }] }
  }
]

export default [
  ...tanstackConfig,
  reactHooks.configs.flat.recommended,
  // Route options must follow the order TanStack Router infers types in (loader before head, ...).
  ...pluginRouter.configs["flat/recommended"],
  // UI primitives come from shadcn; `shadcn add` must not fail lint on its own output.
  {
    files: ["src/components/ui/**/*.tsx"],
    rules: {
      "import/consistent-type-specifier-style": "off",
      "@typescript-eslint/no-unnecessary-condition": "off"
    }
  },
  {
    // Scoped to the files tanstackConfig registers its plugins for; unscoped, any stray .mjs/.cjs file makes ESLint abort with "could not find plugin @typescript-eslint".
    files: ["**/*.{js,ts,tsx}"],
    rules: {
      "import/no-cycle": "off",
      "import/order": "off",
      "sort-imports": "off",
      "@typescript-eslint/array-type": "off",
      "@typescript-eslint/require-await": "off",
      "pnpm/json-enforce-catalog": "off",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/ring-ring\\/50/], TemplateElement[value.raw=/ring-ring\\/50/]",
          message: "Use ring-ring: the 50% ring fails WCAG 1.4.11 (3:1)."
        }
      ]
    }
  },
  ...boundaries,
  {
    ignores: [
      "eslint.config.js",
      "knip.config.js",
      "commitlint.config.mjs",
      "src/routeTree.gen.ts",
      "src/paraglide/**",
      "dist/**",
      ".tanstack/**",
      ".output/**",
      ".vercel/**",
      // Local-only folders: ESLint does not read .gitignore or .git/info/exclude.
      "promo/**",
      "docs/**",
      ".claude/worktrees/**"
    ]
  }
]
