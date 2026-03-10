module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  testMatch: ["**/__tests__/**/*.test.ts", "**/?(*.)+(spec|test).ts"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/ui/**",
    "!src/navigation/**",
  ],
  coveragePathIgnorePatterns: [
    "/node_modules/",
    "/src/ui/",
    "/src/navigation/",
  ],
  transform: {
    "^.+\\.tsx?$": "ts-jest",
  },
};
