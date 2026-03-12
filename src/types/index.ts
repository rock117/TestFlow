export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export type ProtocolType = 'rest' | 'graphql';

export interface DataSourceConfig {
  type: 'file' | 'mysql' | 'postgresql' | 'mongodb' | 'custom';
  enabled: boolean;
  config: Record<string, any>;
}

export interface EnvironmentConfig {
  name: string;
  apiBaseUrl: string;
  variables: Record<string, any>;
  headers: Record<string, string>;
}

export interface RequestConfig {
  url: string;
  method: HttpMethod;
  headers?: Record<string, string>;
  params?: Record<string, any>;
  body?: any;
  timeout?: number;
  protocol?: ProtocolType;
  graphql?: {
    query: string;
    variables?: Record<string, any>;
  };
}

export interface ResponseData {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  data: any;
  responseTime: number;
}

export type AssertionOperator = 
  | 'equals' 
  | 'notEquals' 
  | 'contains' 
  | 'notContains'
  | 'exists' 
  | 'notExists'
  | 'greaterThan' 
  | 'lessThan'
  | 'greaterThanOrEqual'
  | 'lessThanOrEqual'
  | 'matches'
  | 'type'
  | 'jsonSchema';

export interface Assertion {
  type: 'status' | 'headers' | 'body' | 'jsonPath' | 'responseTime' | 'custom';
  path?: string;
  operator: AssertionOperator;
  expected?: any;
  message?: string;
}

export interface ExtractRule {
  name: string;
  type: 'jsonPath' | 'header' | 'body' | 'regex';
  path: string;
}

export interface Dependency {
  testName: string;
  condition?: (context: any) => boolean;
}

export interface TestCase {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  enabled?: boolean;
  skip?: boolean;
  timeout?: number;
  retry?: number;
  dependencies?: Dependency[];
  request: RequestConfig;
  assertions: Assertion[];
  extract?: ExtractRule[];
  beforeScript?: string;
  afterScript?: string;
  dataSource?: string;
}

export interface TestSuite {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  enabled?: boolean;
  baseUrl?: string;
  defaultHeaders?: Record<string, string>;
  tests: TestCase[];
  setup?: string[];
  teardown?: string[];
}

export interface TestResult {
  testCaseId: string;
  testName: string;
  status: 'passed' | 'failed' | 'skipped' | 'error';
  duration: number;
  startTime: Date;
  endTime: Date;
  request?: RequestConfig;
  response?: ResponseData;
  assertions: AssertionResult[];
  error?: Error;
  retries: number;
}

export interface AssertionResult {
  assertion: Assertion;
  passed: boolean;
  actual?: any;
  expected?: any;
  message?: string;
  error?: Error;
}

export interface SuiteResult {
  suiteId: string;
  suiteName: string;
  status: 'passed' | 'failed' | 'partial';
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  duration: number;
  startTime: Date;
  endTime: Date;
  testResults: TestResult[];
}

export interface TestReport {
  id: string;
  name: string;
  environment: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  totalSuites: number;
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  passRate: number;
  suiteResults: SuiteResult[];
  config: Record<string, any>;
}

export interface PluginConfig {
  name: string;
  enabled: boolean;
  config: Record<string, any>;
}

export type HookType = 
  | 'beforeAll' 
  | 'afterAll' 
  | 'beforeSuite' 
  | 'afterSuite' 
  | 'beforeTest' 
  | 'afterTest';

export interface HookContext {
  type: HookType;
  suite?: TestSuite;
  testCase?: TestCase;
  result?: TestResult;
  context: TestContext;
}

export type LogLevel = 'error' | 'warn' | 'info' | 'debug' | 'verbose';

export * from './config';
