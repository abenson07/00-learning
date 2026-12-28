import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "review/flows/**", "supabase/functions/**"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // Time comes from the Clock so it can be simulated (lib/clock).
    files: ["lib/**/*.{ts,tsx}", "app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    ignores: ["lib/clock/**", "**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']", message: "Use a Clock from lib/clock." },
        { selector: "NewExpression[callee.name='Date'][arguments.length=0]", message: "Use a Clock from lib/clock." },
      ],
    },
  },
];

export default eslintConfig;
