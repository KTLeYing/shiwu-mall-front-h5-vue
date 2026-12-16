# shiwu-mall-front-h5-vue

拾物商城-前端-H5（Vue生态）

## 技术栈

Vue 3、TypeScript、Vite、Vue Router、Pinia、Vant、Axios，使用 ESLint 和 Prettier 管理代码规范。

## 本地开发

- Node.js：`^22.18.0 || >=24.12.0`，当前开发环境为 `24.14.0`。
- 包管理器：pnpm `12.29.0`，版本记录在 `package.json` 的 `packageManager` 字段中。

在本目录打开终端：

```powershell
pnpm.cmd install
pnpm.cmd dev
```

开发地址为 <http://localhost:5174>。端口被占用时会报错，不会自动切换端口。

PowerShell 若阻止执行 `pnpm.ps1`，使用上面的 `pnpm.cmd`；在 cmd 中可以使用 `pnpm`。

## 常用命令

```powershell
pnpm.cmd lint          # 检查代码
pnpm.cmd lint:fix      # 自动修复可修复的问题
pnpm.cmd format        # 格式化代码
pnpm.cmd format:check  # 检查格式
pnpm.cmd test          # 验证统一响应和错误处理
pnpm.cmd build         # 类型检查并构建到 dist
pnpm.cmd preview       # 预览构建结果，默认 http://localhost:4174
```

## 目录说明

- `src/main.ts`：应用入口，注册 Pinia、路由并引入公共样式。
- `src/App.vue`：根组件，通过 `RouterView` 显示当前页面。
- `src/router`：路由定义。
- `src/views`：页面组件。
- `src/stores`：Pinia 状态；当前保留一个计数示例。
- `src/api`：按业务划分的接口函数和响应类型。
- `src/utils/request.ts`：Axios 实例和请求错误提示转换。
- `src/types/api.ts`：统一响应和字段错误类型。
- `src/utils/api-response.ts`：响应结构检查、业务异常 `ApiError`。
- `src/assets`：公共样式和资源。
- `vite.config.ts`：开发端口、路径别名等构建配置。

Vant 组件在页面中显式导入，样式在入口统一引入。使用 Chrome 开发者工具的设备模式可以查看移动端布局。

## 第一次接口联调

前端请求逻辑已接入，对应的 Hello 接口位于同级 `shiwu-mall-backend` 工程。页面不会自动发送请求，点击“测试后端接口”后才发起请求。

### 1. 配置开发代理

`.env.development` 中配置后端地址，与 Spring Boot 的默认端口 8080 对应：

```dotenv
API_PROXY_TARGET=http://127.0.0.1:8080
```

如果本机后端端口不同，新建 `.env.development.local` 并填写自己的地址。该文件被 Git 忽略，不影响其他开发者。修改环境文件后需要重新启动 `pnpm.cmd dev`。

`vite.config.ts` 使用 `loadEnv` 读取 `API_PROXY_TARGET`，将 `/api` 请求转发给后端，保留完整的 `/api` 路径。例如：

```text
浏览器：http://localhost:5174/api/v1/store/hello
代理到：http://127.0.0.1:8080/api/v1/store/hello
```

`API_PROXY_TARGET` 由 Vite 的 Node.js 配置使用；它没有 `VITE_` 前缀，不直接暴露给浏览器代码。浏览器始终请求前端所在域名下的 `/api`，由开发代理访问后端。

这是本地开发代理。生产部署时需要由 Nginx 等服务配置 `/api` 转发，构建出的静态文件不会运行 Vite 开发服务。

### 2. 创建统一请求入口

`src/utils/request.ts` 使用 `axios.create` 配置 `baseURL: '/api'`、10 秒超时和 JSON 响应偏好，并将网络异常、超时、常见 HTTP 错误转换成页面提示。

响应拦截器将后端失败响应转换为 `ApiError`，保留模块业务错误码、HTTP 状态、请求编号和字段校验信息。网络异常及非标准代理错误保留原有提示。页面请求属于浏览器同源请求；登录会话和 CSRF 会在登录功能开发时补充。

### 3. 单独定义接口方法

`src/api/hello.ts` 的 `getHello()` 请求 `/v1/store/hello`，与 `baseURL` 拼成 `/api/v1/store/hello`，返回 `ApiResponse<HelloResponse>`。

接口函数先检查统一响应的 `code`、`message`、`data`、`requestId`，再检查业务数据 `data.message`，防止 HTML 或不符合约定的响应被误报成功。注意：Axios 响应的 `response.data` 是整个 JSON，业务消息位于 `response.data.data.message`。

页面目前保留完整响应用于观察协议。日常开发可读取 `result.data` 使用业务数据；若需要特殊业务处理，可以判断 `error instanceof ApiError` 和 `error.code`。通用请求层不硬编码商品、订单等具体模块的错误码。

### 4. 在页面调用

`src/views/HomeView.vue` 的 `handleTestRequest()`：

1. 设置加载状态，清空上次结果和错误。
2. 调用 `getHello()`。
3. 成功后展示 JSON，失败后展示提示。
4. 在 `finally` 中恢复按钮状态，允许再次尝试。

按钮在请求期间显示加载状态并禁用，事件处理函数也检查正在请求的状态，防止重复发送。请求结果仅供本页使用，因此保存在组件内的 `ref` 中，无需放入 Pinia。

### 5. 后端接口与实际联调

`shiwu-mall-backend` 中的 `HelloController` 提供以下真实接口：

| 项目             | 约定                                                            |
| ---------------- | --------------------------------------------------------------- |
| 方法与路径       | `GET /api/v1/store/hello`                                       |
| 查询参数与请求体 | 无                                                              |
| 成功状态         | HTTP 200                                                        |
| 响应类型         | `application/json`                                              |
| 响应内容         | `{code, message, data: {message}, requestId}`，整数成功码为 `0` |
| 访问要求         | 建议作为首次联调的公开测试接口，无需登录                        |

联调步骤：

1. 在 `shiwu-mall-backend` 目录执行 `.\mvnw.cmd spring-boot:run`，启动 Spring Boot（默认端口 8080）。
2. 根据端口修改代理目标并重启前端。
3. 打开 H5 首页和 Chrome 开发者工具的 Network 面板。
4. 点击“测试后端接口”，检查请求路径、HTTP 状态和 Response。
5. 对照后端日志确认请求到达，再确认页面显示返回的消息。

后端未启动时开发代理可能返回 HTTP 500 或 502；接口尚未实现时通常返回 HTTP 404；若 Spring Security 拦截则可能返回 HTTP 401、403 或登录页。页面会展示错误，HTTP 200 的错误结构也不会被当作成功。

以后新增接口时，通常在 `src/api` 中新增接口函数和类型，再由页面调用；代理和 Axios 实例无需重复创建。

统一响应的 `code` 为整数，`0` 表示成功，非零表示失败，`-1` 表示服务端异常。公共错误码使用 `10000` 段，测试模块使用 `20000` 段，后续业务模块独立维护自己的数字区间。前端使用 `code === 0` 判断成功，并拒绝字符串、非整数或超出 Java int 范围的响应码。

业务异常只由后端返回模块错误码，默认 HTTP 200；框架错误保留默认 HTTP 状态，其 JSON 使用通用请求错误码 `10001`，校验失败使用 `10000`，服务端异常使用 `-1`。页面业务逻辑只判断 `code`，不维护 HTTP 状态到业务错误码的映射。请求层继续处理网络中断、超时及没有标准 JSON 的 HTTP 错误。

接口失败时，页面展示后端的安全提示、字段错误和请求编号。可用该编号查服务端日志。`pnpm.cmd test` 使用 Vitest 和 Axios 测试适配器验证协议，不依赖正在运行的后端。
