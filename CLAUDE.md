# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

TestFlow is a TypeScript-based API automation testing framework supporting both REST and GraphQL APIs. It uses a hybrid testing approach with configuration-driven tests (YAML/JSON/CSV) and code-driven tests (TypeScript).

## Development Commands

### Build and Run
```bash
# Build TypeScript to dist/
npm run build              # or bun run build

# Development mode (no build required)
npm run dev -- [command]   # Node.js/ts-node
bun run dev:bun -- [command]  # Bun (faster, recommended for development)

# Type checking
npm run typecheck

# Linting
npm run lint
```

### Running Tests
```bash
# Run all tests (default: dev environment)
npm test                   # or bun test:bun

# Run tests from specific path
npm run dev -- run ./tests/api -e dev
bun run dev:bun -- run ./tests/api -e dev

# CLI options
-e, --env <name>      # Environment (dev/staging/prod)
-r, --report <fmt>    # Report formats: html,json,junit
-o, --output <dir>    # Output directory (default: ./reports)
--email              # Send email report
-v, --verbose        # Detailed logging
--parallel <n>       # Parallel workers
--stop-on-failure    # Stop on first failure
--tags <tags>        # Filter by tags (comma-separated)

# List available tests
npm run dev -- list ./tests/api

# Validate test configuration
npm run dev -- validate ./tests/api
```

## Architecture Overview

### Core Components (src/)

**CLI Layer** (`cli/`)
- Entry point using Commander.js
- Commands: run, list, validate, env

**Core Engine** (`core/`)
- `TestRunner` - Orchestrates test execution, retry logic, lifecycle hooks
- `TestScheduler` - Topological sort for test dependencies, handles DAG construction
- `TestContext` - Shared variable storage, template resolution (`${env.VAR}`, `${ctx.var}`)

**HTTP Layer** (`http/`)
- `HttpClient` - Axios-based with timeout, retry, logging
- `RestAdapter` - REST API implementation
- `GraphQLAdapter` - GraphQL implementation

**Assertion System** (`assertions/`)
- `AssertionEngine` - Evaluates assertions against HTTP responses
- 13 operators: equals, notEquals, contains, notContains, exists, notExists, greaterThan, lessThan, greaterThanOrEqual, lessThanOrEqual, matches, type, jsonSchema
- 6 assertion types: status, headers, body, jsonPath, responseTime, custom

**Data Loaders** (`loaders/`)
- `FileLoader` - YAML/JSON/CSV test files
- `DatabaseLoader` - MySQL/PostgreSQL via Knex.js
- `DataLoaderRegistry` - Manages multiple loaders

**Reporters** (`reporters/`)
- HTML (visual with charts)
- JSON (machine-readable)
- JUnit XML (CI/CD integration)

**Plugin System** (`plugins/`)
- BasePlugin interface
- Lifecycle hooks: beforeAll, beforeSuite, beforeTest, afterTest, afterSuite, afterAll
- EmailPlugin for notifications

### Test Execution Flow

1. CLI parses arguments and loads environment config
2. TestContext initialized with environment variables
3. DataLoaderRegistry loads test files (YAML/JSON/CSV)
4. TestScheduler analyzes dependencies and performs topological sort
5. TestRunner executes tests by dependency levels
6. Assertions evaluated via AssertionEngine
7. Variables extracted to TestContext for dependent tests
8. Reporters generate output
9. Plugins receive lifecycle hook callbacks

### Dependency Management

Tests can depend on other tests using the `dependencies` field. The scheduler:
- Builds a DAG of test dependencies
- Detects cycles (skips tests in cycles)
- Performs topological sort
- Groups tests by level for parallel execution
- Skips tests whose dependencies failed

### TypeScript Configuration

- **Path aliases** configured in tsconfig.json:
  - `@core/*`, `@loaders/*`, `@http/*`, `@assertions/*`, `@reporters/*`, `@plugins/*`, `@types/*`, `@utils/*`
- **Strict mode** enabled
- **Target**: ES2022, **Module**: CommonJS
- **Output**: dist/ (not used during dev with ts-node/bun)

### Testing Approaches

**1. Configuration-Driven (YAML/JSON/CSV)**
- Declarative test definitions in `tests/api/`
- Example structure:
  ```yaml
  id: suite-name
  name: Suite Description
  baseUrl: ${env.API_BASE_URL}
  tests:
    - id: test-id
      name: Test Name
      request:
        method: POST
        url: /endpoint
        body: { key: value }
      assertions:
        - type: status
          operator: equals
          expected: 200
      extract:
        - name: varName
          type: jsonPath
          path: $.data.field
      dependencies:
        - testName: other-test-id
  ```

**2. Code-Driven (TypeScript)**
- Programmatic control in `tests/suites/`
- Import from 'testflow' package
- Use `createTestSuite()` and `createTestCase()` helpers

### Variable Resolution

- `${env.VAR_NAME}` - Environment variables from .env files
- `${ctx.varName}` - Context variables extracted from previous tests
- Resolved recursively in objects via `TestContext.resolveObject()`

### Environment Configuration

- Environment files in `config/environments/` (.env.dev, .env.staging, .env.prod)
- Selected via `-e` flag (default: dev)
- Database connections, API URLs, SMTP settings

### Key Patterns

1. **Plugin Extension**: Extend BasePlugin, implement lifecycle hooks
2. **Custom Assertions**: Register with AssertionEngine.register()
3. **Custom Loaders**: Extend DataLoader base class, register with DataLoaderRegistry
4. **Error Handling**: Failed assertions don't throw; they mark test as failed and continue

### File Structure Notes

- Source code in `src/` (framework - rarely modified)
- Test files in `tests/` (user workspace - frequently modified)
- Reports generated to `reports/`
- TypeScript path aliases allow clean imports: `import { X } from '@core/module'`
