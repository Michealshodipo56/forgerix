/** @type {import("eslint").Linter.Config} */
module.exports = {
  root: true,
  extends: ["@promptforge/eslint-config/nextjs"],
  parserOptions: {
    project: "./tsconfig.json",
    tsconfigRootDir: __dirname,
  },
};
