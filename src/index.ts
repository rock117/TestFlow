import { TestRunner, TestContext } from './core';
import { FileLoader, DatabaseLoader, DataLoaderRegistry } from './loaders';
import { HttpClient, RestAdapter, GraphQLAdapter } from './http';
import { AssertionEngine, AssertionValidators } from './assertions';
import { ReportGenerator, JsonReporter, HtmlReporter, JUnitReporter } from './reporters';
import { PluginManager, BasePlugin, EmailPlugin } from './plugins';
import { TestSuite, TestCase, TestReport, SuiteResult, TestResult, Assertion, AssertionResult } from './types';
import { EnvLoader } from './utils/env-loader';
import { logger, setLogLevel, addFileTransport } from './utils/logger';

export const version = '1.0.0';

export function createTestSuite(config: Partial<TestSuite> & tests: Partial<TestCase>[]): TestSuite {
  return {
    id: config.id ?? crypto.randomUUID(),
    name: config.name ?? 'Unnamed Suite',
    description: config.description,
    tags: config.tags ?? [],
    enabled: config.enabled ?? true,
    baseUrl: config.baseUrl,
    defaultHeaders: config.defaultHeaders,
    tests: tests ?? [],
    setup: config.setup,
    teardown: config.teardown
  };
}

export function createTestCase(config: Partial<TestCase>): TestCase {
  return {
    id: config.id ?? crypto.randomUUID(),
    name: config.name ?? 'Unnamed Test',
    description: config.description,
    tags: config.tags ?? [],
    enabled: config.enabled ?? true,
    skip: config.skip ?? false,
    timeout: config.timeout,
    retry: config.retry,
    dependencies: config.dependencies ?? [],
    request: config.request,
    assertions: config.assertions ?? [],
    extract: config.extract ?? [],
    beforeScript: config.beforeScript,
    afterScript: config.afterScript,
    dataSource: config.dataSource
  };
}
