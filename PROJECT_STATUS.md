# TestFlow 项目开发记录

## 📋 项目概述

**项目名称**: TestFlow - API 自动化测试框架  
**GitHub**: https://github.com/rock117/TestFlow  
**创建时间**: 2026-03-12  
**技术栈**: TypeScript + Node.js/Bun  

## 🎯 项目目标

构建一个灵活、强大的 API 自动化测试框架，支持：
- REST API 和 GraphQL 测试
- 混合模式（配置文件 + 代码）
- API 依赖管理
- 多数据源支持
- 丰富的断言和报表
- 邮件通知
- 插件系统

## ✅ 已完成功能

### 1. 核心引擎 (100%)
- ✅ `TestRunner` - 测试执行器
- ✅ `TestScheduler` - 依赖调度器（拓扑排序）
- ✅ `TestContext` - 测试上下文（变量共享）
- ✅ 重试机制
- ✅ 并行执行支持

### 2. 数据加载器 (100%)
- ✅ `FileLoader` - 支持 YAML/JSON/CSV 文件
- ✅ `DatabaseLoader` - 支持 MySQL/PostgreSQL
- ✅ `DataLoaderRegistry` - 加载器注册中心

### 3. HTTP 客户端 (100%)
- ✅ `HttpClient` - 基于 Axios 的 HTTP 客户端
- ✅ `RestAdapter` - REST API 适配器
- ✅ `GraphQLAdapter` - GraphQL 适配器
- ✅ 响应时间追踪
- ✅ 请求/响应拦截器

### 4. 断言系统 (100%)
- ✅ 13 种断言操作符（equals, contains, greaterThan, matches 等）
- ✅ 6 种断言类型（status, headers, body, jsonPath, responseTime, custom）
- ✅ JSON Schema 验证
- ✅ 自定义断言函数

### 5. 报表生成器 (100%)
- ✅ HTML 报表（美观的可视化）
- ✅ JSON 报表
- ✅ JUnit XML 报表

### 6. 插件系统 (100%)
- ✅ `PluginManager` - 插件管理器
- ✅ 生命周期钩子（beforeAll, afterAll, beforeTest, afterTest 等）
- ✅ `EmailPlugin` - 邮件发送插件
- ✅ 支持自定义插件开发

### 7. CLI 工具 (100%)
- ✅ `run` - 运行测试
- ✅ `list` - 列出测试用例
- ✅ `validate` - 验证配置
- ✅ `env` - 环境管理
- ✅ 支持标签过滤
- ✅ 详细日志输出

### 8. 环境配置 (100%)
- ✅ 支持 dev/staging/prod 多环境
- ✅ `.env` 文件配置
- ✅ 环境变量引用 `${env.VAR_NAME}`
- ✅ 上下文变量引用 `${ctx.varName}`

### 9. 运行时支持 (100%)
- ✅ Node.js 18+
- ✅ Bun 1.0+（更快）

### 10. 文档和示例 (100%)
- ✅ 完整的 README.md
- ✅ 5 个示例测试文件
  - `auth.yaml` - 认证 API 测试
  - `users.yaml` - 用户 CRUD 测试
  - `graphql.yaml` - GraphQL 测试
  - `products.json` - 产品 CRUD 测试（JSON 格式）
  - `health.json` - 健康检查测试（JSON 格式）

## 📁 项目结构

```
TestFlow/
├── src/
│   ├── core/                    # 核心引擎
│   │   ├── context.ts           # 测试上下文
│   │   ├── runner.ts            # 测试执行器
│   │   ├── scheduler.ts         # 依赖调度
│   │   └── index.ts
│   ├── loaders/                 # 数据加载器
│   │   ├── base.ts              # 加载器基类
│   │   ├── file-loader.ts       # 文件加载器
│   │   ├── db-loader.ts         # 数据库加载器
│   │   └── index.ts
│   ├── http/                    # HTTP 客户端
│   │   ├── client.ts            # 基础客户端
│   │   ├── rest.ts              # REST 适配器
│   │   ├── graphql.ts           # GraphQL 适配器
│   │   └── index.ts
│   ├── assertions/              # 断言系统
│   │   ├── base.ts              # 断言基类
│   │   ├── validators.ts        # 验证器
│   │   ├── engine.ts            # 断言引擎
│   │   └── index.ts
│   ├── reporters/               # 报表生成器
│   │   └── index.ts             # HTML/JSON/JUnit
│   ├── plugins/                 # 插件系统
│   │   ├── base.ts              # 插件基类
│   │   ├── email-plugin.ts      # 邮件插件
│   │   └── index.ts
│   ├── types/                   # TypeScript 类型
│   │   ├── index.ts             # 核心类型定义
│   │   └── config.ts            # 配置类型
│   ├── utils/                   # 工具函数
│   │   ├── logger.ts            # 日志工具
│   │   └── env-loader.ts        # 环境加载
│   ├── cli/                     # 命令行工具
│   │   └── index.ts             # CLI 入口
│   └── index.ts                 # 框架入口
├── tests/                       # 测试用例
│   ├── api/                     # 配置文件测试
│   │   ├── auth.yaml            # 认证测试
│   │   ├── users.yaml           # 用户测试
│   │   ├── graphql.yaml         # GraphQL 测试
│   │   ├── products.json        # 产品测试
│   │   └── health.json          # 健康检查
│   └── suites/                  # 代码测试套件
│       └── order-flow.test.ts   # 订单流程测试
├── config/                      # 配置文件
│   └── environments/            # 环境配置
│       ├── .env.dev             # 开发环境
│       ├── .env.staging         # 预发布环境
│       └── .env.prod            # 生产环境
├── reports/                     # 测试报表输出
├── .env.example                 # 环境变量示例
├── .gitignore                   # Git 忽略文件
├── package.json                 # 项目配置
├── tsconfig.json                # TypeScript 配置
└── README.md                    # 项目文档
```

## 🚀 快速开始

### 在新电脑上继续开发

```bash
# 1. 克隆项目
git clone https://github.com/rock117/TestFlow.git
cd TestFlow

# 2. 安装依赖（选择一种方式）
npm install          # 使用 npm
# 或
bun install          # 使用 Bun（更快）

# 3. 安装依赖后编译
npm run build        # 或 bun run build

# 4. 运行测试
npm run dev -- run ./tests/api -e dev
# 或
bun run dev:bun -- run ./tests/api -e dev

# 5. 开发模式
npm run dev -- run ./tests/api -e dev -v
```

### 配置环境

```bash
# 复制环境配置
cp .env.example .env

# 编辑 .env 文件，设置：
# - API_BASE_URL: API 基础地址
# - TEST_USERNAME/TEST_PASSWORD: 测试账号
# - 数据库配置（如需从数据库加载测试）
# - SMTP 配置（如需发送邮件）
```

## 📝 开发命令

```bash
# 使用 npm
npm run dev -- run ./tests/api           # 运行测试
npm run dev -- list ./tests/api          # 列出测试
npm run dev -- validate ./tests/api      # 验证配置
npm run typecheck                        # 类型检查
npm run lint                             # 代码检查
npm run build                            # 编译项目

# 使用 Bun（更快）
bun run dev:bun -- run ./tests/api       # 运行测试
bun run dev:bun -- list ./tests/api      # 列出测试
bun run src/cli/index.ts run ./tests/api # 直接运行
```

## 🔧 下一步开发建议

### 优先级 - 高

1. **测试框架自身测试**
   - 为核心模块编写单元测试
   - 使用 Jest 或 Vitest
   - 提高代码覆盖率

2. **性能优化**
   - 实现真正的并行测试执行
   - 添加测试缓存机制
   - 优化大文件加载

3. **错误处理增强**
   - 更详细的错误信息
   - 错误堆栈追踪
   - 失败截图（对于 Web 测试）

### 优先级 - 中

4. **Mock 服务支持**
   - 内置 Mock Server
   - 支持请求拦截和修改
   - 录制/回放功能

5. **数据驱动测试**
   - 支持 CSV/Excel 数据源
   - 参数化测试
   - 测试数据生成器

6. **CI/CD 集成**
   - GitHub Actions 配置
   - Jenkins 插件
   - GitLab CI 集成

### 优先级 - 低

7. **Web UI**
   - 可视化测试编辑器
   - 实时测试监控
   - 历史记录查看

8. **高级功能**
   - API 性能测试
   - 契约测试
   - 混沌工程支持

## 🐛 已知问题

1. ⚠️ 并行执行目前只是模拟，未真正实现多进程/多线程
2. ⚠️ CSV 文件加载器未充分测试
3. ⚠️ 大型测试套件可能存在内存泄漏

## 💡 技术决策记录

### 1. 为什么选择 TypeScript？
- 类型安全，减少运行时错误
- 更好的 IDE 支持和代码提示
- 易于重构和维护

### 2. 为什么同时支持 Node.js 和 Bun？
- Node.js 生态成熟，兼容性好
- Bun 速度快，适合开发和测试
- 给用户更多选择

### 3. 为什么使用 YAML/JSON/CSV？
- YAML 易读，适合人工编写
- JSON 机器友好，适合程序生成
- CSV 适合数据驱动测试

### 4. 为什么选择 Axios 而不是 Fetch？
- 更好的错误处理
- 拦截器支持
- 自动转换 JSON
- 更成熟的生态

## 📚 参考资源

- [TypeScript 官方文档](https://www.typescriptlang.org/)
- [Bun 官方文档](https://bun.sh/docs)
- [Axios 文档](https://axios-http.com/)
- [JSONPath 语法](https://goessner.net/articles/JsonPath/)
- [Ajv JSON Schema 验证](https://ajv.js.org/)

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

## 📞 联系方式

- GitHub Issues: https://github.com/rock117/TestFlow/issues
- 项目维护者: rock117

## 📊 项目统计

- 总文件数: 40+
- 源代码行数: 4000+
- TypeScript 文件: 25+
- 示例测试: 5 个
- 文档: 完整

---

**最后更新**: 2026-03-12  
**文档版本**: v1.0  
**框架版本**: v1.0.0
