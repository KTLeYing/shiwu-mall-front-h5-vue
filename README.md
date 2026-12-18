# 拾物商城 H5

Vue 3 + TypeScript + Vite + Vant + Pinia + Vue Router + Axios

## 当前功能

- 生活方式商城首页：三组可暂停轮播、五类导航、专题卡片、商品筛选搜索、好物预览和底部导航，兼容移动端和桌面端
- 首页内容集中在 `src/data/home.ts`，当前为独立的示例商品和运营配置，素材位于 `src/assets/storefront`，后续替换为真实商品、运营接口；当前页面不提供下单功能
- 首页已移除 Hello 接口测试区，协议示例保留在 API 与自动测试中

- 会员注册、登录、个人中心、退出登录
- 刷新页面后从后端恢复身份，初始化期间显示加载状态
- 独立 H5 会话、CSRF 校验、登录失效跳转及安全站内返回
- 统一整数响应码与字段错误提示，请求编号仅供内部排查

商品、购物车、订单等功能按后续业务模块逐步接入

## 启动

使用 package.json 指定的 Node.js 版本与 pnpm，在本目录执行：

```powershell
pnpm.cmd install
pnpm.cmd dev
```

默认地址为 [http://localhost:5174](http://localhost:5174)，停止服务按 Ctrl + C

后端需按同级 `shiwu-mall-backend/README.md` 配置 MySQL、Redis 和账号初始化，然后启动；前端默认代理到 8080，现有旧版 Hello 后端不具备新的登录接口，需要运行本次实现的后端版本

## 页面

| 路径        | 内容           | 访问条件     |
| ----------- | -------------- | ------------ |
| `/`         | 商城首页       | 游客可访问   |
| `/login`    | 会员登录       | 游客可访问   |
| `/register` | 会员注册       | 游客可访问   |
| `/profile`  | 个人中心       | 需要会员登录 |

注册成功后进入登录页，不会自动建立登录身份；用户名为 4—32 位字母、数字或 `._-`，提交时规范化为小写；密码为 6—64 个字符且 UTF-8 不超过 72 字节

## 开发代理

`.env.development` 默认配置：

```dotenv
API_PROXY_TARGET=http://127.0.0.1:8080
```

端口不同时，在被 Git 忽略的 `.env.development.local` 中覆盖，修改后重启 Vite；后端地址只供 Vite 使用，不通过 `VITE_` 变量暴露给页面

请求层 `baseURL` 为 `/api/h5`：

```text
页面请求 /test/hello
浏览器访问 /api/h5/test/hello
Vite 原样代理到 http://127.0.0.1:8080/api/h5/test/hello
```

生产环境由 Nginx 等服务提供静态资源并原样代理 API，Vite 开发代理不会随 dist 发布

## 登录请求流程

1. 页面初始化通过当前端 `GET /api/h5/auth/csrf` 获取 Token，再请求 `/auth/me` 恢复身份
2. 浏览器自动携带 HttpOnly 会话 Cookie，前端不读取或保存会话 ID
3. POST、PUT、PATCH、DELETE 由请求拦截器合并获取 CSRF 并添加服务端指定的请求头
4. 登录 POST 成功后清除旧身份、刷新 CSRF，再读取当前会员
5. 401 或业务码 `10002` 清理当前端状态并引导登录；403 或 `10003` 只提示无权限
6. `10010` 表示 CSRF 失效，清理 Token 后由用户重试，不自动重放写请求
7. 退出成功后只清理当前 H5 会话，Admin 身份保持独立

身份版本与 CSRF 版本分别维护，旧会话迟到的 401 不会清掉新登录状态，普通 Token 更新也不会屏蔽真实的会话失效

## 代码位置

| 文件或目录                     | 职责                                 |
| ------------------------------ | ------------------------------------ |
| `src/utils/session-client.ts`  | 独立 Axios、CSRF、失效通知及请求版本 |
| `src/utils/request.ts`         | H5 请求实例与安全错误提示            |
| `src/utils/api-response.ts`    | 数字协议校验、ApiError、字段错误     |
| `src/utils/auth-navigation.ts` | 返回地址白名单                       |
| `src/api/auth.ts`              | 注册、登录、当前会员和退出 API       |
| `src/stores/auth.ts`           | 内存身份、启动恢复与并发去重         |
| `src/router/index.ts`          | 页面路由、登录守卫与失效跳转         |
| `src/views`                    | 首页、登录、注册与个人中心           |
| `src/utils/__tests__`          | 协议、CSRF、身份切换及竞态验证       |

`code` 是整数：`0` 成功，非零失败，`-1` 服务端异常；页面仅展示业务或可理解的网络提示，requestId 保留在接口响应和 ApiError 中用于排查，不显示在页面提示中

不在 localStorage 保存密码、会话 ID 或完整身份信息，页面使用服务端恢复结果

## 检查命令

```powershell
pnpm.cmd test
pnpm.cmd lint
pnpm.cmd build
pnpm.cmd format:check
```

Vitest 使用内存 Axios adapter 验证请求及状态行为，不依赖正在运行的后端；真实 Cookie 和两端隔离另在后端集成测试及浏览器中验证
