# 在新电脑上继续 TestFlow 项目

## 🚀 快速开始（5分钟）

### 1. 克隆项目
```bash
git clone https://github.com/rock117/TestFlow.git
cd TestFlow
```

### 2. 选择包管理器并安装

#### 使用 npm（推荐生产环境）
```bash
npm install
npm run build
```

#### 使用 Bun（推荐开发环境，更快）
```bash
# 安装 Bun（如果未安装）
# Windows: powershell -c "irm bun.sh/install.ps1 | iex"
# macOS/Linux: curl -fsSL https://bun.sh/install | bash

bun install
bun run build
```

### 3. 配置环境
```bash
# 复制环境配置文件
cp .env.example .env

# 编辑 .env 文件，设置你的 API 地址和数据库连接
# 或者使用预设环境
# cp config/environments/.env.dev .env
```

### 4. 运行测试
```bash
# 使用 npm
npm run dev -- run ./tests/api -e dev

# 使用 bun
bun run dev:bun -- run ./tests/api -e dev
```

### 5. 查看报表
```bash
# 测试完成后，报表会生成在 reports/ 目录
# HTML 报表可以直接在浏览器打开
open reports/test-report-*.html
```

## 📁 项目结构快速了解

```
TestFlow/
├── src/                    # 源代码（不需要修改）
│   ├── core/              # 核心引擎
│   ├── loaders/           # 数据加载器
│   ├── http/              # HTTP 客户端
│   ├── assertions/        # 断言系统
│   ├── reporters/         # 报表生成器
│   ├── plugins/           # 插件系统
│   └── cli/               # 命令行工具
├── tests/                  # 测试用例（你的工作区）
│   ├── api/               # YAML/JSON 测试配置
│   └── suites/            # TypeScript 测试套件
├── config/                 # 配置文件
│   └── environments/      # 环境配置
├── reports/               # 测试报表输出
├── PROJECT_STATUS.md      # 项目状态（重要！）
└── README.md              # 使用文档
```

## 🔧 开发工作流

### 创建第一个测试

1. **创建测试文件** (`tests/api/my-first-test.yaml`):
```yaml
id: my-first-api-test
name: My First API Test
tests:
  - id: test-1
    name: Test Health Endpoint
    request:
      method: GET
      url: /health
    assertions:
      - type: status
        operator: equals
        expected: 200
```

2. **运行测试**:
```bash
npm run dev -- run tests/api/my-first-test.yaml -e dev
```

### 调试技巧

```bash
# 启用详细日志
npm run dev -- run ./tests/api -e dev -v

# 只运行特定标签的测试
npm run dev -- run ./tests/api --tags smoke

# 列出所有测试
npm run dev -- list ./tests/api

# 验证配置文件
npm run dev -- validate ./tests/api
```

## 🎯 接下来可以做什么

1. ✅ 阅读 `PROJECT_STATUS.md` 了解已完成功能
2. ✅ 查看 `tests/api/` 目录下的示例
3. ✅ 阅读完整 `README.md` 文档
4. ✅ 创建自己的测试用例
5. ✅ 配置邮件通知
6. ✅ 开发自定义插件

## 🆘 遇到问题？

### 常见问题

**Q: 安装依赖失败？**
```bash
# 清除缓存重试
rm -rf node_modules package-lock.json bun.lockb
npm install  # 或 bun install
```

**Q: 编译失败？**
```bash
# 检查 TypeScript 版本
npm run typecheck

# 如果类型错误，尝试重新安装依赖
npm install
```

**Q: 测试无法运行？**
```bash
# 检查环境配置
cat .env

# 确保 API_BASE_URL 正确
# 确保数据库连接正常（如果使用）
```

**Q: 邮件发送失败？**
```bash
# 检查 SMTP 配置
grep SMTP .env

# 测试邮件配置
# 在 .env 中设置正确的 SMTP 信息
```

### 获取帮助

1. 查看项目文档：`README.md` 和 `PROJECT_STATUS.md`
2. 查看示例代码：`tests/` 目录
3. 提交 Issue: https://github.com/rock117/TestFlow/issues

## 💻 IDE 设置（推荐）

### VS Code
安装以下扩展：
- TypeScript Importer
- YAML (by Red Hat)
- REST Client
- GitLens

### WebStorm/IntelliJ
内置 TypeScript 和 YAML 支持。

## 🔐 重要提示

1. **不要提交** `.env` 文件到 Git（已在 .gitignore）
2. **不要提交** `reports/` 和 `node_modules/`
3. **建议提交** 测试用例和配置文件
4. **备份** 定期备份重要的测试配置

## 📝 编辑器配置建议

### VS Code settings.json
```json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.preferences.importModuleSpecifier": "relative",
  "yaml.schemas": {
    "./src/types/test-case.schema.json": ["tests/**/*.yaml", "tests/**/*.yml"]
  }
}
```

## 🎨 测试用例编写技巧

### 1. YAML 格式（推荐）
```yaml
id: user-api
name: User API Tests
tests:
  - id: create-user
    name: Create User
    request:
      method: POST
      url: /api/users
      body:
        name: Test User
    assertions:
      - type: status
        operator: equals
        expected: 201
```

### 2. JSON 格式
```json
{
  "id": "user-api",
  "tests": [
    {
      "id": "create-user",
      "request": {
        "method": "POST",
        "url": "/api/users"
      }
    }
  ]
}
```

### 3. TypeScript 格式
```typescript
import { createTestSuite, createTestCase } from 'testflow';

export default createTestSuite({
  id: 'user-api',
  tests: [
    createTestCase({
      id: 'create-user',
      request: {
        method: 'POST',
        url: '/api/users'
      }
    })
  ]
});
```

## ⚡ 性能优化提示

1. **使用 Bun** 运行测试（比 Node.js 快 2-3 倍）
2. **分组测试** 避免单个文件过大
3. **合理使用依赖** 只在必要时设置依赖关系
4. **并行执行** 使用 `--parallel` 参数（实验性）

---

**祝你开发愉快！** 🎉

如有问题，随时查看 PROJECT_STATUS.md 或提交 Issue。
