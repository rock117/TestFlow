# TestFlow 框架架构与执行流程

## 一、整体架构概览

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              CLI Layer                                   │
│                         src/cli/index.ts                                 │
│                    (Command Parsing & Entry Point)                       │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                            Core Engine                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                   │
│  │ TestRunner   │  │TestScheduler │  │ TestContext  │                   │
│  │ (执行器)      │──│ (调度器)      │──│ (上下文)     │                   │
│  └──────────────┘  └──────────────┘  └──────────────┘                   │
└─────────────────────────────────────────────────────────────────────────┘
         │                   │                    │
         ▼                   ▼                    ▼
┌────────────────┐ ┌────────────────┐ ┌────────────────┐ ┌────────────────┐
│   HTTP Layer   │ │ Assertion Sys  │ │    Loaders     │ │    Plugins     │
│  ┌──────────┐  │ │  ┌──────────┐  │ │  ┌──────────┐  │ │  ┌──────────┐  │
│  │HttpClient│  │ │  │ Engine   │  │ │  │ FileLoader│ │ │  │ Plugin   │  │
│  ├──────────┤  │ │  ├──────────┤  │ │  ├──────────┤  │ │  │ Manager  │  │
│  │RestAdapt.│  │ │  │Validators│  │ │  │ DBLoader  │  │ │  ├──────────┤  │
│  │GraphQLAd.│  │ │  └──────────┘  │ │  └──────────┘  │ │  │EmailPlg. │  │
│  └──────────┘  │ └────────────────┘ └────────────────┘ │  └──────────┘  │
└────────────────┘                                         └────────────────┘
                                    │
                                    ▼
                        ┌────────────────────┐
                        │    Reporters       │
                        │ ┌────┐┌────┐┌────┐ │
                        │ │HTML││JSON││JUnit│ │
                        │ └────┘└────┘└────┘ │
                        └────────────────────┘
```

---

## 二、模块详解

### 2.1 CLI 层 (`src/cli/`)

**职责**: 命令行解析、参数处理、流程编排入口

**核心组件**:
- `program` - Commander.js 命令行程序
- `runTests()` - 执行测试的主函数
- `listTests()` - 列出可用测试
- `validateTests()` - 验证测试配置
- `manageEnv()` - 环境管理

**支持的命令**:
```
testflow run <path>     # 运行测试
testflow list <path>    # 列出测试
testflow validate <path># 验证配置
testflow env <action>   # 环境管理
```

---

### 2.2 核心引擎 (`src/core/`)

#### 2.2.1 TestRunner - 测试执行器

**文件**: `src/core/runner.ts`

**职责**: 
- 协调所有组件执行测试
- 管理测试生命周期
- 处理重试机制
- 触发插件钩子

**核心方法**:
| 方法 | 说明 |
|------|------|
| `runSuites(suites)` | 执行多个测试套件 |
| `runSuite(suite)` | 执行单个测试套件 |
| `runTest(testCase)` | 执行单个测试用例 |
| `executeTest()` | 实际执行测试逻辑 |
| `buildRequest()` | 构建HTTP请求配置 |
| `extractValues()` | 从响应中提取变量 |

**配置选项** (`RunnerOptions`):
```typescript
{
  context: TestContext;      // 测试上下文
  httpTimeout: number;       // HTTP超时 (默认30s)
  retryCount: number;        // 重试次数
  parallelWorkers: number;   // 并行worker数
  stopOnFailure: boolean;    // 失败即停止
}
```

#### 2.2.2 TestScheduler - 依赖调度器

**文件**: `src/core/scheduler.ts`

**职责**: 
- 分析测试依赖关系
- 拓扑排序确定执行顺序
- 检测循环依赖
- 按层级分组并行执行

**核心方法**:
| 方法 | 说明 |
|------|------|
| `schedule(suite)` | 分析并调度单个套件 |
| `detectCycles()` | 检测循环依赖 (DFS) |
| `topologicalSort()` | 拓扑排序 |
| `calculateLevels()` | 计算依赖层级 |
| `groupByLevel()` | 按层级分组 |
| `getExecutableTests()` | 获取可执行的测试 |

**调度算法流程**:
```
1. 构建依赖图 (DAG)
2. 检测循环依赖 → 有环则跳过
3. 拓扑排序 → 线性执行顺序
4. 计算层级 → 同层级可并行
```

#### 2.2.3 TestContext - 测试上下文

**文件**: `src/core/context.ts`

**职责**: 
- 存储和共享测试变量
- 管理环境变量
- 变量模板解析

**核心方法**:
| 方法 | 说明 |
|------|------|
| `set(key, value)` | 设置上下文变量 |
| `get(key)` | 获取上下文变量 |
| `getEnv(key)` | 获取环境变量 |
| `resolveVariable(str)` | 解析字符串中的变量 |
| `resolveObject(obj)` | 递归解析对象中的变量 |

**变量引用语法**:
```
${env.VAR_NAME}  → 环境变量
${ctx.varName}   → 上下文变量
```

---

### 2.3 HTTP 层 (`src/http/`)

**文件结构**:
```
src/http/
├── client.ts      # 基础HTTP客户端 (基于Axios)
├── rest.ts        # REST API 适配器
├── graphql.ts     # GraphQL 适配器
└── index.ts       # 导出
```

#### HttpClient

**职责**: 
- 封装 Axios 请求
- 请求/响应拦截
- 响应时间追踪

**核心功能**:
- 自动超时处理
- 请求日志记录
- 响应转换 (统一格式)
- 不自动抛出HTTP错误 (`validateStatus: () => true`)

#### RestAdapter / GraphQLAdapter

**职责**: 适配不同协议的请求构建和执行

---

### 2.4 断言系统 (`src/assertions/`)

**文件结构**:
```
src/assertions/
├── base.ts        # 断言基类
├── validators.ts  # 操作符验证器
├── engine.ts      # 断言引擎
└── index.ts       # 导出
```

#### AssertionEngine

**职责**: 
- 注册和管理断言类型
- 评估断言表达式

**支持的断言类型**:
| 类型 | 说明 |
|------|------|
| `status` | HTTP状态码断言 |
| `headers` | 响应头断言 |
| `body` | 响应体断言 |
| `jsonPath` | JSONPath 路径断言 |
| `responseTime` | 响应时间断言 |
| `custom` | 自定义函数断言 |

**支持的操作符**:
```
equals, notEquals, contains, notContains,
exists, notExists, greaterThan, lessThan,
greaterThanOrEqual, lessThanOrEqual,
matches, type, jsonSchema
```

---

### 2.5 数据加载器 (`src/loaders/`)

**文件结构**:
```
src/loaders/
├── base.ts           # 加载器基类
├── file-loader.ts    # 文件加载器 (YAML/JSON/CSV)
├── db-loader.ts      # 数据库加载器 (MySQL/PostgreSQL)
└── index.ts          # DataLoaderRegistry
```

#### DataLoaderRegistry

**职责**: 
- 管理多种数据加载器
- 统一的加载接口

#### FileLoader

**支持的格式**:
- `.yaml` / `.yml` - YAML 格式
- `.json` - JSON 格式
- `.csv` - CSV 格式 (数据驱动)

---

### 2.6 插件系统 (`src/plugins/`)

**文件结构**:
```
src/plugins/
├── base.ts            # 插件基类和管理器
├── email-plugin.ts    # 邮件通知插件
└── index.ts           # 导出
```

#### PluginManager

**职责**: 
- 注册/注销插件
- 执行生命周期钩子

**生命周期钩子**:
```
beforeAll    → 所有测试开始前
beforeSuite  → 每个套件开始前
beforeTest   → 每个测试开始前
afterTest    → 每个测试结束后
afterSuite   → 每个套件结束后
afterAll     → 所有测试结束后
```

---

### 2.7 报表生成器 (`src/reporters/`)

**文件结构**:
```
src/reporters/
└── index.ts    # HTML/JSON/JUnit 报表生成器
```

**支持的格式**:
| 格式 | 说明 | 用途 |
|------|------|------|
| HTML | 美观的可视化报表 | 人工查看 |
| JSON | 结构化数据 | 程序处理 |
| JUnit XML | 标准测试格式 | CI/CD 集成 |

---

## 三、测试执行完整流程

### 3.1 流程图

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           用户执行命令                                    │
│              testflow run ./tests/api -e dev                             │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. CLI 解析                                                              │
│    ├── 解析命令行参数 (path, env, report等)                               │
│    ├── 设置日志级别 (verbose模式)                                         │
│    └── 加载环境配置 (.env.dev)                                            │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. 初始化                                                                │
│    ├── 创建 TestContext (注入环境变量)                                    │
│    ├── 创建 DataLoaderRegistry                                           │
│    ├── 加载测试文件 (YAML/JSON) → TestSuite[]                            │
│    ├── 标签过滤 (如指定 --tags)                                           │
│    └── 创建 TestRunner                                                   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 3. 执行测试套件 (TestRunner.runSuites)                                    │
│    │                                                                     │
│    ├── ▶ beforeAll 钩子                                                  │
│    │                                                                     │
│    ├── ┌───────────────────────────────────────────────────────────┐    │
│    │   │ 4. 执行单个套件 (runSuite)                                  │    │
│    │   │   ├── 清理套件数据 (suiteData)                              │    │
│    │   │   ├── ▶ beforeSuite 钩子                                   │    │
│    │   │   ├── 执行 setup 脚本                                      │    │
│    │   │   │                                                        │    │
│    │   │   ├── 5. 调度测试 (TestScheduler.schedule)                  │    │
│    │   │   │   ├── 构建依赖图                                       │    │
│    │   │   │   ├── 检测循环依赖                                     │    │
│    │   │   │   ├── 拓扑排序                                         │    │
│    │   │   │   └── 计算执行层级                                     │    │
│    │   │   │                                                        │    │
│    │   │   ├── ┌─────────────────────────────────────────────────┐  │    │
│    │   │   │   │ 6. 执行测试 (runTest) - 遍历调度结果             │  │    │
│    │   │   │   │   │                                            │  │    │
│    │   │   │   │   ├── 检查依赖是否通过                          │  │    │
│    │   │   │   │   │   └── 依赖失败 → 跳过测试                   │  │    │
│    │   │   │   │   │                                            │  │    │
│    │   │   │   │   ├── ▶ beforeTest 钩子                        │  │    │
│    │   │   │   │   │                                            │  │    │
│    │   │   │   │   ├── 重试循环 (attempt 0 → maxRetries)         │  │    │
│    │   │   │   │   │   │                                        │  │    │
│    │   │   │   │   │   ├── 7. executeTest()                     │  │    │
│    │   │   │   │   │   │   ├── 执行 beforeScript                │  │    │
│    │   │   │   │   │   │   ├── 构建请求 (buildRequest)          │  │    │
│    │   │   │   │   │   │   ├── 变量解析 (resolveObject)         │  │    │
│    │   │   │   │   │   │   ├── 发送HTTP请求                     │  │    │
│    │   │   │   │   │   │   │   ├── REST → RestAdapter           │  │    │
│    │   │   │   │   │   │   │   └── GraphQL → GraphQLAdapter     │  │    │
│    │   │   │   │   │   │   ├── 执行断言 (AssertionEngine)        │  │    │
│    │   │   │   │   │   │   ├── 提取变量 (extractValues)          │  │    │
│    │   │   │   │   │   │   └── 执行 afterScript                 │  │    │
│    │   │   │   │   │   │                                        │  │    │
│    │   │   │   │   │   └── 失败且可重试 → 继续下一次尝试         │  │    │
│    │   │   │   │   │                                            │  │    │
│    │   │   │   │   ├── ▶ afterTest 钩子                         │  │    │
│    │   │   │   │   └── 记录结果 (passed/failed/error)            │  │    │
│    │   │   │   │                                                │  │    │
│    │   │   │   └─────────────────────────────────────────────────┘  │    │
│    │   │   │                                                        │    │
│    │   │   ├── 执行 teardown 脚本                                   │    │
│    │   │   ├── ▶ afterSuite 钩子                                   │    │
│    │   │   └── 返回 SuiteResult                                     │    │
│    │   │                                                            │    │
│    │   └───────────────────────────────────────────────────────────┘    │
│    │                                                                     │
│    ├── ▶ afterAll 钩子                                                  │
│    │                                                                     │
│    └── 返回 RunnerResult { report, success }                            │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 8. 生成报表                                                              │
│    ├── ReportGenerator.generate(report, formats)                        │
│    │   ├── HTML 报表                                                    │
│    │   ├── JSON 报表                                                    │
│    │   └── JUnit XML 报表                                               │
│    └── 输出报表路径                                                      │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 9. 输出结果                                                              │
│    ├── 打印测试摘要 (总数/通过/失败/跳过/通过率)                          │
│    ├── 打印报表路径                                                      │
│    └── 退出码 (0=成功, 1=失败)                                           │
└─────────────────────────────────────────────────────────────────────────┘
```

### 3.2 时序图

```
User          CLI         EnvLoader    FileLoader    TestRunner    Scheduler    HttpClient    AssertionEngine
  │            │              │            │             │             │            │              │
  │─run cmd───>│              │            │             │             │            │              │
  │            │──load env───>│            │             │             │            │              │
  │            │<───config────│            │             │             │            │              │
  │            │              │            │             │             │            │              │
  │            │──load tests──────────────>│             │             │            │              │
  │            │<───TestSuite[]────────────│             │             │            │              │
  │            │              │            │             │             │            │              │
  │            │─────runSuites(suites)──────────────────>│             │            │              │
  │            │              │            │             │             │            │              │
  │            │              │            │             │──schedule──>│            │              │
  │            │              │            │             │<──order─────│            │              │
  │            │              │            │             │             │            │              │
  │            │              │            │             │──request────────────────>│              │
  │            │              │            │             │<──response───────────────│              │
  │            │              │            │             │             │            │              │
  │            │              │            │             │──assert─────────────────────────────────>│
  │            │              │            │             │<──result────────────────────────────────│
  │            │              │            │             │             │            │              │
  │            │<─────TestReport─────────────────────────│             │            │              │
  │            │              │            │             │             │            │              │
  │<──summary──│              │            │             │             │            │              │
```

---

## 四、数据流

### 4.1 请求数据流

```
测试配置 (YAML/JSON)
       │
       ▼
┌──────────────────┐
│    TestSuite     │  id, name, baseUrl, defaultHeaders, tests[]
└──────────────────┘
       │
       ▼
┌──────────────────┐
│    TestCase      │  id, name, request, assertions, extract, dependencies
└──────────────────┘
       │
       ▼ buildRequest() + resolveObject()
┌──────────────────┐
│  RequestConfig   │  url, method, headers, body, params
└──────────────────┘
       │
       ▼ HTTP Layer
┌──────────────────┐
│  ResponseData    │  status, statusText, headers, data, responseTime
└──────────────────┘
       │
       ├──────────────────────┐
       ▼                      ▼
┌──────────────────┐   ┌──────────────────┐
│ AssertionEngine  │   │  Extract Values  │
│   断言验证        │   │   变量提取        │
└──────────────────┘   └──────────────────┘
       │                      │
       ▼                      ▼
┌──────────────────┐   ┌──────────────────┐
│ AssertionResult  │   │   TestContext    │
│   断言结果        │   │   存储变量        │
└──────────────────┘   └──────────────────┘
```

### 4.2 结果数据流

```
┌──────────────────┐
│   TestResult     │  testCaseId, status, duration, assertions, error
└──────────────────┘
       │
       ▼ aggregate
┌──────────────────┐
│   SuiteResult    │  suiteId, status, totalTests, passed, failed, testResults[]
└──────────────────┘
       │
       ▼ aggregate
┌──────────────────┐
│   TestReport     │  id, environment, totalTests, passRate, suiteResults[]
└──────────────────┘
       │
       ▼ generate
┌──────────────────────────────────────┐
│             Reports                   │
│  ┌────────┐ ┌────────┐ ┌────────┐   │
│  │  HTML  │ │  JSON  │ │ JUnit  │   │
│  └────────┘ └────────┘ └────────┘   │
└──────────────────────────────────────┘
```

---

## 五、核心类型定义

### 5.1 测试定义类型

```typescript
// 测试套件
interface TestSuite {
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

// 测试用例
interface TestCase {
  id: string;
  name: string;
  request: RequestConfig;
  assertions: Assertion[];
  dependencies?: Dependency[];
  extract?: ExtractRule[];
  beforeScript?: string;
  afterScript?: string;
  retry?: number;
  timeout?: number;
  enabled?: boolean;
  skip?: boolean;
}

// 断言
interface Assertion {
  type: 'status' | 'headers' | 'body' | 'jsonPath' | 'responseTime' | 'custom';
  path?: string;
  operator: AssertionOperator;
  expected?: any;
  message?: string;
}
```

### 5.2 结果类型

```typescript
// 测试结果
interface TestResult {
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

// 测试报告
interface TestReport {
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
```

---

## 六、扩展点

### 6.1 自定义插件

```typescript
import { BasePlugin, HookContext } from './plugins';

class MyPlugin extends BasePlugin {
  readonly name = 'my-plugin';
  
  async beforeTest(context: HookContext): Promise<void> {
    console.log(`Starting test: ${context.testCase?.name}`);
  }
  
  async afterTest(context: HookContext): Promise<void> {
    console.log(`Finished test: ${context.testCase?.name}`);
  }
}

// 注册
runner.registerPlugin(new MyPlugin());
```

### 6.2 自定义断言

```typescript
assertionEngine.register('myAssertion', {
  type: 'myAssertion',
  async evaluate(assertion, response, context) {
    // 自定义验证逻辑
    return {
      assertion,
      passed: true/false,
      actual: ...,
      expected: ...,
      message: '...'
    };
  }
});
```

### 6.3 自定义数据加载器

```typescript
import { DataLoader } from './loaders/base';

class MyLoader extends DataLoader {
  readonly name = 'my-loader';
  
  async loadTestSuites(source: string): Promise<TestSuite[]> {
    // 自定义加载逻辑
  }
}

// 注册
registry.register(new MyLoader());
```

---

## 七、配置文件格式

### 7.1 YAML 格式示例

```yaml
id: auth-suite
name: Authentication Tests
baseUrl: ${env.API_BASE_URL}
defaultHeaders:
  Content-Type: application/json

tests:
  - id: login
    name: User Login
    request:
      method: POST
      url: /auth/login
      body:
        username: ${env.TEST_USERNAME}
        password: ${env.TEST_PASSWORD}
    assertions:
      - type: status
        operator: equals
        expected: 200
      - type: jsonPath
        path: $.token
        operator: exists
    extract:
      - name: authToken
        type: jsonPath
        path: $.token

  - id: get-profile
    name: Get User Profile
    dependencies:
      - testName: login
    request:
      method: GET
      url: /user/profile
      headers:
        Authorization: Bearer ${ctx.authToken}
    assertions:
      - type: status
        operator: equals
        expected: 200
```

### 7.2 JSON 格式示例

```json
{
  "id": "health-suite",
  "name": "Health Check Tests",
  "tests": [
    {
      "id": "health-check",
      "name": "API Health Check",
      "request": {
        "method": "GET",
        "url": "${env.API_BASE_URL}/health"
      },
      "assertions": [
        {
          "type": "status",
          "operator": "equals",
          "expected": 200
        }
      ]
    }
  ]
}
```

---

## 八、依赖调度示例

### 8.1 依赖图示例

```
TestA (无依赖)
    │
    ├──> TestB (依赖 A)
    │        │
    │        └──> TestD (依赖 B, C)
    │
    └──> TestC (依赖 A)

执行层级:
Level 0: TestA
Level 1: TestB, TestC (可并行)
Level 2: TestD
```

### 8.2 调度输出

```javascript
scheduler.schedule(suite);
// 返回:
{
  scheduled: [
    { testCase: TestA, dependencies: [], level: 0 },
    { testCase: TestB, dependencies: ['TestA'], level: 1 },
    { testCase: TestC, dependencies: ['TestA'], level: 1 },
    { testCase: TestD, dependencies: ['TestB', 'TestC'], level: 2 }
  ],
  skipped: [],
  cycles: []
}
```

---

## 九、错误处理策略

| 错误类型 | 处理方式 |
|---------|---------|
| 配置加载失败 | 抛出异常，终止执行 |
| 依赖未找到 | 跳过该测试 |
| 循环依赖 | 跳过循环中的所有测试 |
| HTTP 请求失败 | 根据重试配置重试 |
| 断言失败 | 标记测试失败，继续执行 |
| 脚本执行错误 | 标记测试错误 |
| 插件钩子失败 | 记录错误，继续执行 |

---

**文档版本**: v1.0  
**最后更新**: 2026-03-12
