import { 
  TestSuite, 
  TestCase, 
  TestResult, 
  SuiteResult, 
  TestReport,
  ResponseData,
  AssertionResult,
  RequestConfig
} from '../types';
import { TestContext } from './context';
import { TestScheduler, ScheduledTest } from './scheduler';
import { HttpClient, RestAdapter, GraphQLAdapter } from '../http';
import { AssertionEngine } from '../assertions';
import { ReportGenerator } from '../reporters';
import { PluginManager, Plugin } from '../plugins';
import { DataLoaderRegistry } from '../loaders';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

export interface RunnerOptions {
  context: TestContext;
  httpTimeout?: number;
  retryCount?: number;
  parallelWorkers?: number;
  stopOnFailure?: boolean;
}

export interface RunnerResult {
  report: TestReport;
  success: boolean;
}

export class TestRunner {
  private context: TestContext;
  private scheduler: TestScheduler;
  private httpClient: HttpClient;
  private assertionEngine: AssertionEngine;
  private pluginManager: PluginManager;
  private dataLoaderRegistry: DataLoaderRegistry;
  private options: Required<RunnerOptions>;
  private completedTests: Set<string> = new Set();
  private failedTests: Set<string> = new Set();

  constructor(
    options: RunnerOptions,
    pluginManager?: PluginManager,
    dataLoaderRegistry?: DataLoaderRegistry
  ) {
    this.options = {
      context: options.context,
      httpTimeout: options.httpTimeout ?? 30000,
      retryCount: options.retryCount ?? 0,
      parallelWorkers: options.parallelWorkers ?? 1,
      stopOnFailure: options.stopOnFailure ?? false
    };
    
    this.context = this.options.context;
    this.scheduler = new TestScheduler(this.context);
    this.httpClient = new HttpClient(this.options.httpTimeout);
    this.assertionEngine = new AssertionEngine();
    this.pluginManager = pluginManager ?? new PluginManager();
    this.dataLoaderRegistry = dataLoaderRegistry ?? new DataLoaderRegistry();
  }

  registerPlugin(plugin: Plugin): void {
    this.pluginManager.register(plugin);
  }

  async runSuites(suites: TestSuite[]): Promise<RunnerResult> {
    const reportId = uuidv4();
    const startTime = new Date();

    await this.pluginManager.executeHook('beforeAll', {
      type: 'beforeAll',
      context: this.context
    });

    const suiteResults: SuiteResult[] = [];
    let totalPassed = 0;
    let totalFailed = 0;
    let totalSkipped = 0;

    for (const suite of suites) {
      if (suite.enabled === false) {
        continue;
      }

      const suiteResult = await this.runSuite(suite);
      suiteResults.push(suiteResult);
      
      totalPassed += suiteResult.passed;
      totalFailed += suiteResult.failed;
      totalSkipped += suiteResult.skipped;

      if (this.options.stopOnFailure && suiteResult.failed > 0) {
        break;
      }
    }

    const endTime = new Date();
    const totalTests = totalPassed + totalFailed + totalSkipped;

    const report: TestReport = {
      id: reportId,
      name: 'TestFlow Execution Report',
      environment: this.context.getEnv('ACTIVE_ENV') ?? 'unknown',
      startTime,
      endTime,
      duration: endTime.getTime() - startTime.getTime(),
      totalSuites: suites.length,
      totalTests,
      passed: totalPassed,
      failed: totalFailed,
      skipped: totalSkipped,
      passRate: totalTests > 0 ? (totalPassed / totalTests) * 100 : 0,
      suiteResults,
      config: {}
    };

    await this.pluginManager.executeHook('afterAll', {
      type: 'afterAll',
      context: this.context
    });

    return {
      report,
      success: totalFailed === 0
    };
  }

  async runSuite(suite: TestSuite): Promise<SuiteResult> {
    const startTime = new Date();
    const testResults: TestResult[] = [];

    this.context.suiteData = {};
    this.completedTests.clear();
    this.failedTests.clear();

    await this.pluginManager.executeHook('beforeSuite', {
      type: 'beforeSuite',
      suite,
      context: this.context
    });

    if (suite.setup) {
      for (const setupScript of suite.setup) {
        await this.executeScript(setupScript, this.context);
      }
    }

    const scheduleResult = this.scheduler.schedule(suite);
    const scheduledTests = scheduleResult.scheduled;

    for (const scheduled of scheduledTests) {
      if (scheduled.dependencies.some(dep => this.failedTests.has(dep))) {
        const skippedResult = this.createSkippedResult(
          scheduled.testCase,
          'Dependency failed'
        );
        testResults.push(skippedResult);
        continue;
      }

      const result = await this.runTest(scheduled.testCase, suite);
      testResults.push(result);

      if (result.status === 'passed') {
        this.completedTests.add(scheduled.testCase.id);
      } else if (result.status === 'failed' || result.status === 'error') {
        this.completedTests.add(scheduled.testCase.id);
        this.failedTests.add(scheduled.testCase.id);
      }
    }

    if (suite.teardown) {
      for (const teardownScript of suite.teardown) {
        await this.executeScript(teardownScript, this.context);
      }
    }

    await this.pluginManager.executeHook('afterSuite', {
      type: 'afterSuite',
      suite,
      context: this.context
    });

    const endTime = new Date();
    const passed = testResults.filter(r => r.status === 'passed').length;
    const failed = testResults.filter(r => r.status === 'failed' || r.status === 'error').length;
    const skipped = testResults.filter(r => r.status === 'skipped').length;

    return {
      suiteId: suite.id,
      suiteName: suite.name,
      status: failed === 0 ? 'passed' : (passed > 0 ? 'partial' : 'failed'),
      totalTests: testResults.length,
      passed,
      failed,
      skipped,
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
      testResults
    };
  }

  async runTest(testCase: TestCase, suite?: TestSuite): Promise<TestResult> {
    const startTime = new Date();
    let lastError: Error | undefined;
    let retries = 0;
    const maxRetries = testCase.retry ?? this.options.retryCount;

    await this.pluginManager.executeHook('beforeTest', {
      type: 'beforeTest',
      testCase,
      context: this.context
    });

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      retries = attempt;
      
      try {
        const result = await this.executeTest(testCase, suite, startTime, attempt);
        if (result.status === 'passed' || attempt === maxRetries) {
          result.retries = retries;
          
          await this.pluginManager.executeHook('afterTest', {
            type: 'afterTest',
            testCase,
            result,
            context: this.context
          });
          
          return result;
        }
        
        lastError = result.error;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        logger.debug(`Test "${testCase.name}" attempt ${attempt + 1} failed:`, lastError.message);
      }
    }

    const endTime = new Date();
    const errorResult: TestResult = {
      testCaseId: testCase.id,
      testName: testCase.name,
      status: 'error',
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
      assertions: [],
      error: lastError,
      retries
    };

    await this.pluginManager.executeHook('afterTest', {
      type: 'afterTest',
      testCase,
      result: errorResult,
      context: this.context
    });

    return errorResult;
  }

  private async executeTest(
    testCase: TestCase,
    suite: TestSuite | undefined,
    startTime: Date,
    attempt: number
  ): Promise<TestResult> {
    let request: RequestConfig;
    let response: ResponseData | undefined;
    const assertionResults: AssertionResult[] = [];

    try {
      if (testCase.beforeScript) {
        await this.executeScript(testCase.beforeScript, this.context);
      }

      request = this.buildRequest(testCase, suite);
      request = this.context.resolveObject(request);

      const timeout = testCase.timeout ?? this.options.httpTimeout;
      const protocol = testCase.request.protocol ?? 'rest';

      if (protocol === 'graphql') {
        const graphqlAdapter = new GraphQLAdapter(this.httpClient);
        response = await graphqlAdapter.execute(request, timeout);
      } else {
        const restAdapter = new RestAdapter(this.httpClient);
        response = await restAdapter.execute(request, timeout);
      }

      for (const assertion of testCase.assertions) {
        const resolvedAssertion = this.context.resolveObject(assertion);
        const result = await this.assertionEngine.evaluate(
          resolvedAssertion,
          response,
          this.context
        );
        assertionResults.push(result);
      }

      const failedAssertions = assertionResults.filter(r => !r.passed);
      const endTime = new Date();

      if (failedAssertions.length > 0) {
        return {
          testCaseId: testCase.id,
          testName: testCase.name,
          status: 'failed',
          duration: endTime.getTime() - startTime.getTime(),
          startTime,
          endTime,
          request,
          response,
          assertions: assertionResults,
          retries: attempt
        };
      }

      if (testCase.extract) {
        this.extractValues(testCase.extract, response, this.context);
      }

      if (testCase.afterScript) {
        await this.executeScript(testCase.afterScript, this.context);
      }

      return {
        testCaseId: testCase.id,
        testName: testCase.name,
        status: 'passed',
        duration: endTime.getTime() - startTime.getTime(),
        startTime,
        endTime,
        request,
        response,
        assertions: assertionResults,
        retries: attempt
      };
    } catch (error) {
      const endTime = new Date();
      return {
        testCaseId: testCase.id,
        testName: testCase.name,
        status: 'error',
        duration: endTime.getTime() - startTime.getTime(),
        startTime,
        endTime,
        request,
        response,
        assertions: assertionResults,
        error: error instanceof Error ? error : new Error(String(error)),
        retries: attempt
      };
    }
  }

  private buildRequest(testCase: TestCase, suite?: TestSuite): RequestConfig {
    const baseUrl = suite?.baseUrl ?? this.context.getEnv('API_BASE_URL') ?? '';
    
    let url = testCase.request.url;
    if (baseUrl && !url.startsWith('http')) {
      url = baseUrl.replace(/\/$/, '') + (url.startsWith('/') ? url : '/' + url);
    }

    const headers: Record<string, string> = {
      ...suite?.defaultHeaders,
      ...testCase.request.headers
    };

    return {
      ...testCase.request,
      url,
      headers
    };
  }

  private extractValues(
    rules: { name: string; type: string; path: string }[],
    response: ResponseData,
    context: TestContext
  ): void {
    for (const rule of rules) {
      try {
        let value: any;

        switch (rule.type) {
          case 'jsonPath':
            value = this.extractJsonPath(response.data, rule.path);
            break;
          case 'header':
            value = response.headers[rule.path.toLowerCase()];
            break;
          case 'body':
            value = response.data;
            break;
          case 'regex':
            const match = JSON.stringify(response.data).match(new RegExp(rule.path));
            value = match ? match[1] ?? match[0] : undefined;
            break;
          default:
            value = this.extractJsonPath(response.data, rule.path);
        }

        if (value !== undefined) {
          context.set(rule.name, value);
          logger.debug(`Extracted ${rule.name}:`, value);
        }
      } catch (error) {
        logger.warn(`Failed to extract ${rule.name} using ${rule.type}:${rule.path}`);
      }
    }
  }

  private extractJsonPath(data: any, path: string): any {
    const { JSONPath } = require('jsonpath-plus');
    const result = JSONPath({ path, json: data, wrap: false });
    return result;
  }

  private async executeScript(script: string, context: TestContext): Promise<void> {
    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    const fn = new AsyncFunction('context', 'ctx', script);
    await fn(context, context);
  }

  private createSkippedResult(testCase: TestCase, reason: string): TestResult {
    const now = new Date();
    return {
      testCaseId: testCase.id,
      testName: testCase.name,
      status: 'skipped',
      duration: 0,
      startTime: now,
      endTime: now,
      assertions: [],
      error: new Error(reason),
      retries: 0
    };
  }
}
