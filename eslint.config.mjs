import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const core = Array.isArray(nextCoreWebVitals) ? nextCoreWebVitals : nextCoreWebVitals.default;

const eslintConfig = [
  ...core,
  {
    files: ["**/*.{mjs,js}"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        Buffer: "readonly",
        fetch: "readonly",
        URL: "readonly",
        URLSearchParams: "readonly",
        Response: "readonly",
        Request: "readonly",
        Headers: "readonly",
        FormData: "readonly",
      },
    },
  },
];

export default eslintConfig;
