# TestFlow

🚀 **灵活强大的 API 自动化测试框架** - 支持 REST 和 GraphQL

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node.js-18+-green)](https://nodejs.org/)
[![Bun](https://img.shields.io/badge/Bun-1.0+-purple)](https://bun.sh/)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

## ✨ 特性

- 🔥 **多协议支持** - REST API 和 GraphQL 测试
- 📦 **混合模式** - YAML/JSON/CSV 配置文件 + TypeScript 代码定义测试
- 🔗 **依赖管理** - API 之间的依赖关系自动调度执行
- 📊 **多数据源** - 从文件(YAML/JSON/CSV)、MySQL、PostgreSQL 加载测试数据
- ✅ **丰富断言** - 内置多种断言类型，支持自定义断言
- 📈 **测试报表** - HTML、JSON、JUnit 格式报表
- 📧 **邮件通知** - 测试完成后自动发送邮件报告
- 🌍 **多环境** - 支持 dev/staging/prod 多套环境配置
- 🔌 **插件系统** - 灵活的插件扩展机制

- 🚀 **高性能** - 支持 Node.js 和 Bun 运行时

## 📦 安装

### 使用 npm

```bash
# 克隆项目
git clone https://github.com/rock117/TestFlow.git
cd TestFlow

# 安装依赖
npm install

# 编译项目
npm run build
```

### 使用 Bun (推荐)

[Bun](https://bun.sh/) 是一个快速的一体化 JavaScript 运行时，提供更快的依赖安装和执行速度。

```bash
# 克隆项目
git clone https://github.com/rock117/TestFlow.git
cd TestFlow

# 安装依赖 (比 npm 快 20-30 倍)
bun install

# 编译项目
bun run build

# 或者直接运行 (无需编译)
bun run src/cli/index.ts run ./tests/api
```

### 运行测试

```bash
# 使用 npm
npm run dev -- run ./tests/api -e dev

# 使用 bun (更快)
bun run dev:bun -- run ./tests/api -e dev

# 或者全局安装后直接使用
testflow run ./tests/api -e dev
```

### 使用 Bun (推荐)

[Bun](https://bun.sh/) 是一个快速的一体化 JavaScript 运行时，提供更快的依赖安装和执行速度。

```bash
# 克隆项目
git clone https://github.com/rock117/TestFlow.git
cd TestFlow

# 安装依赖 (比 npm 快 10-20 倍)
bun install

# 编译项目
bun run build
```

## 🚀 快速开始

### 1. 配置环境

复制环境配置文件并根据需要修改：

```bash
# 使用开发环境配置
cp .env.example .env
```

编辑 `.env` 文件或使用预设环境：

```bash
# config/environments/.env.dev
API_BASE_URL=http://localhost:3000
```

### 2. 创建测试用例

**YAML 方式** (`tests/api/auth.yaml`):

```yaml
id: auth-api
name: Authentication API Tests
tests:
  - id: login-success
    name: Login with valid credentials
    request:
      method: POST
      url: /api/auth/login
      body:
        username: ${env.TEST_USERNAME}
        password: ${env.TEST_PASSWORD}
    assertions:
      - type: status
        operator: equals
        expected: 200
      - type: jsonPath
        path: $.data.token
        operator: exists
    extract:
      - name: authToken
        type: jsonPath
        path: $.data.token
```

**TypeScript 方式** (`tests/suites/order-flow.test.ts`):

```typescript
import { createTestSuite, createTestCase } from 'testflow';

const loginTest = createTestCase({
  id: 'login',
  name: 'User Login',
  request: {
    method: 'POST',
    url: '/api/auth/login',
    body: { username: 'admin', password: '123456' }
  },
  assertions: [
    { type: 'status', operator: 'equals', expected: 200 }
  ],
  extract: [
    { name: 'token', type: 'jsonPath', path: '$.data.token' }
  ]
});

export default createTestSuite({
  id: 'order-flow',
  name: 'Order Flow Tests',
  tests: [loginTest]
});
```

**JSON 方式** (`tests/api/products.json`):

```json
{
  "id": "products-api",
  "name": "Products API Tests",
  "tags": ["products", "crud"],
  "tests": [
    {
      "id": "list-products",
      "name": "List all products",
      "request": {
        "method": "GET",
        "url": "/api/products",
        "params": { "page": 1, "limit": 20 }
      },
      "assertions": [
        { "type": "status", "operator": "equals", "expected": 200 },
        { "type": "jsonPath", "path": "$.data", "operator": "type", "expected": "array" }
      ]
    },
    {
      "id": "create-product",
      "name": "Create new product",
      "request": {
        "method": "POST",
        "url": "/api/products",
        "body": {
          "name": "Test Product",
          "price": 99.99
        }
      },
      "assertions": [
        { "type": "status", "operator": "equals", "expected": 201 }
      ],
      "extract": [
        { "name": "productId", "type": "jsonPath", "path": "$.data.id" }
      ]
    }
  ]
}
```

### 3. 运行测试

#### 使用 npm

```bash
# 运行所有测试 (使用 dev 环境)
npm test

# 指定环境运行
npm run dev -- run -e staging

# 使用 CLI
node dist/cli/index.js run ./tests/api -e dev

# 过滤标签
node dist/cli/index.js run ./tests/api --tags smoke,critical

# 启用邮件通知
node dist/cli/index.js run ./tests/api --email
```

#### 使用 Bun (更快)
```bash
# 运行所有测试 (使用 dev 环境)
bun test:bun

# 指定环境运行
bun run dev:bun -- run -e staging

# 使用 CLI
bun run src/cli/index.ts run ./tests/api -e dev

# 过滤标签
bun run src/cli/index.ts run ./tests/api --tags smoke,critical
# 启用邮件通知
bun run src/cli/index.ts run ./tests/api --email
```

## 📖 文档

### 命令行工具

```bash
# 运行测试
testflow run [path] [options]

选项:
  -e, --env <environment>    环境名称 (default: "dev")
  -r, --report <formats>     报表格式 (default: "html,json")
  -o, --output <dir>         报表输出目录 (default: "./reports")
  --email                    发送邮件报告
  -v, --verbose              详细日志
  --parallel <workers>       并行工作线程数
  --stop-on-failure          失败时停止
  --tags <tags>              按标签过滤

# 列出测试
testflow list [path]

# 验证测试配置
testflow validate [path]

# 环境管理
testflow env list
```

### 断言类型

| 类型 | 说明 | 示例 |
|------|------|------|
| `status` | HTTP 状态码 | `{ type: 'status', operator: 'equals', expected: 200 }` |
| `headers` | 响应头 | `{ type: 'headers', path: 'content-type', operator: 'contains', expected: 'json' }` |
| `body` | 响应体 | `{ type: 'body', operator: 'exists' }` |
| `jsonPath` | JSONPath 表达式 | `{ type: 'jsonPath', path: '$.data.id', operator: 'exists' }` |
| `responseTime` | 响应时间(ms) | `{ type: 'responseTime', operator: 'lessThan', expected: 1000 }` |
| `custom` | 自定义函数 | `{ type: 'custom', expected: (res, ctx) => res.data.success }` |

### 断言操作符

| 操作符 | 说明 |
|--------|------|
| `equals` | 等于 |
| `notEquals` | 不等于 |
| `contains` | 包含 |
| `notContains` | 不包含 |
| `exists` | 存在 |
| `notExists` | 不存在 |
| `greaterThan` | 大于 |
| `lessThan` | 小于 |
| `greaterThanOrEqual` | 大于等于 |
| `lessThanOrEqual` | 小于等于 |
| `matches` | 正则匹配 |
| `type` | 类型检查 |
| `jsonSchema` | JSON Schema 验证 |

### 测试依赖

```yaml
tests:
  - id: login
    name: Login
    request: { ... }
    extract:
      - name: token
        type: jsonPath
        path: $.data.token

  - id: get-user
    name: Get User
    dependencies:
      - testName: login    # 依赖 login 测试
    request:
      method: GET
      url: /api/user/me
      headers:
        Authorization: Bearer ${ctx.token}  # 使用提取的 token
```

### GraphQL 测试

```yaml
tests:
  - id: graphql-query
    name: GraphQL Query
    request:
      method: POST
      url: /graphql
      protocol: graphql
      graphql:
        query: |
          query GetUser($id: ID!) {
            user(id: $id) { id name email }
          }
        variables:
          id: "123"
    assertions:
      - type: jsonPath
        path: $.data.user
        operator: exists
```

### 数据提取

```yaml
extract:
  - name: authToken      # 存储到上下文的名称
    type: jsonPath       # 提取类型
    path: $.data.token   # JSONPath 路径
```

提取类型：
- `jsonPath` - JSONPath 表达式
- `header` - 响应头
- `body` - 整个响应体
- `regex` - 正则表达式

### 环境配置

```
# config/environments/.env.dev
NODE_ENV=development
ACTIVE_ENV=dev
API_BASE_URL=http://localhost:3000

DB_MYSQL_HOST=localhost
DB_MYSQL_PORT=3306
DB_MYSQL_USER=testflow
DB_MYSQL_PASSWORD=testflow123
DB_MYSQL_DATABASE=testflow_dev

# 邮件配置
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=noreply@example.com
SMTP_PASSWORD=your-password
EMAIL_FROM=TestFlow <noreply@example.com>
EMAIL_TO=team@example.com
```

### 变量引用

```yaml
# 环境变量
username: ${env.TEST_USERNAME}

# 上下文变量 (从其他测试提取)
token: ${ctx.authToken}
```

### 插件开发

```typescript
import { BasePlugin, HookContext } from 'testflow';

class MyPlugin extends BasePlugin {
  readonly name = 'my-plugin';

  async beforeTest(context: HookContext): Promise<void> {
    console.log(`Before test: ${context.testCase?.name}`);
  }

  async afterTest(context: HookContext): Promise<void> {
    console.log(`After test: ${context.result?.status}`);
  }
}

// 注册插件
runner.registerPlugin(new MyPlugin());
```

## 📁 项目结构
```
TestFlow/
├── src/
│   ├── core/           # 核心引擎 (Runner, Scheduler, Context)
│   ├── loaders/        # 数据加载器 (File, Database)
│   ├── http/           # HTTP 客户端 (REST, GraphQL)
│   ├── assertions/     # 断言系统
│   ├── reporters/      # 报表生成器
│   ├── plugins/        # 插件系统
│   ├── types/          # TypeScript 类型定义
│   ├── utils/          # 工具函数
│   └── cli/            # 命令行工具
├── tests/
│   ├── api/            # YAML/JSON 测试配置
│   │   ├── auth.yaml      # 认证测试 (YAML)
│   │   ├── users.yaml      # 用户测试 (YAML)
│   │   ├── products.json  # 产品测试 (JSON)
│   │   └── health.json    # 健康检查 (JSON)
│   └── suites/         # TypeScript 测试套件
├── config/
│   └── environments/   # 环境配置文件
├── reports/            # 测试报表输出目录
└── package.json
```
TestFlow/
├── src/
│   ├── core/           # 核心引擎 (Runner, Scheduler, Context)
│   ├── loaders/        # 数据加载器 (File, Database)
│   ├── http/           # HTTP 客户端 (REST, GraphQL)
│   ├── assertions/     # 断言系统
│   ├── reporters/      # 报表生成器
│   ├── plugins/        # 插件系统
│   ├── types/          # TypeScript 类型定义
│   ├── utils/          # 工具函数
│   └── cli/            # 命令行工具
├── tests/
│   ├── api/            # YAML/JSON 测试配置
│   └── suites/         # TypeScript 测试套件
├── config/
│   └── environments/   # 环境配置文件
├── reports/            # 测试报表输出目录
└── package.json
```
TestFlow/
├── src/
│   ├── core/           # 核心引擎 (Runner, Scheduler, Context)
│   ├── loaders/        # 数据加载器 (File, Database)
│   ├── http/           # HTTP 客户端 (REST, GraphQL)
│   ├── assertions/     # 断言系统
│   ├── reporters/      # 报表生成器
│   ├── plugins/        # 插件系统
│   ├── types/          # TypeScript 类型定义
│   ├── utils/          # 工具函数
│   └── cli/            # 命令行工具
├── tests/
│   ├── api/            # YAML/JSON 测试配置
│   └── suites/         # TypeScript 测试套件
├── config/
│   └── environments/   # 环境配置文件
├── reports/            # 测试报表输出目录
└── package.json
```

## 🔧 开发

### 使用 npm

```bash
# 开发模式
npm run dev -- run ./tests/api

# 类型检查
npm run typecheck

# 代码检查
npm run lint

# 编译
npm run build
```

### 使用 Bun

```bash
# 开发模式 (更快)
bun run dev:bun -- run ./tests/api

# 类型检查
bun run typecheck

# 编译
bun run build
```


## 📄 License

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

**Made with ❤️ by TestFlow Team**
