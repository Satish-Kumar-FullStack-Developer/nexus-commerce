{
  "testEnvironment": "node",
  "coveragePathIgnorePatterns": ["/node_modules/"],
  "testMatch": ["**/__tests__/**/*.js", "**/?(*.)+(spec|test).js"],
  "collectCoverageFrom": [
    "services/**/*.js",
    "api-gateway/**/*.js",
    "shared/**/*.js",
    "!**/node_modules/**",
    "!**/dist/**"
  ],
  "coverageThreshold": {
    "global": {
      "branches": 50,
      "functions": 50,
      "lines": 50,
      "statements": 50
    }
  },
  "testTimeout": 10000
}
