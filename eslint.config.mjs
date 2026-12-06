import nextConfig from "eslint-config-next";
import firebaseRulesPlugin from "@firebase/eslint-plugin-security-rules";

const config = [
  {
    ignores: ["dist/**/*", ".next/**/*", "node_modules/**/*"],
  },
  ...nextConfig,
  firebaseRulesPlugin.configs["flat/recommended"],
  {
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
];

export default config;
