# 维护自己的 Codex++

日常使用个人源码构建的 `.app`；需要上游新功能或修复时，手动合并已审阅的稳定版本，测试并启动验收后再切换。不要用上游安装包覆盖定制版，也不要用 GitHub 的“丢弃提交后同步 Fork”来更新。

## 仓库与版本

- `origin`：<https://github.com/cxin3813/CodexPlusPlus>，保存个人 `main` 和可用版本标签。
- `upstream`：<https://github.com/BigPizzaV3/CodexPlusPlus>，原作者源码。
- `main`：当前选定的上游基线，加独立的个人定制提交；不自动追踪最新版，不改写已发布历史。
- `local/v1.12.1-no-promotions-20261028`：v1.12.1 个人定制版本标签。
- `local/v1.10.0-no-promotions-20261021`：v1.10.0 个人定制版本标签。
- `local/pre-update-v1.10.0-20261021`：升级前恢复点；原始定制基线为 `local/usage-no-promotions-20261021`。
- 2026-10-21 建立 Fork 时，上游基线为 `42feefdd`。新 Fork 自动带入的较新 `main` 已另存为 `codex/fork-initial-main-20261021`；它不是已验收的个人版本。

首次初始化为了让新 Fork 的 `main` 对应当前定制基线，在保存初始分支后用精确 lease 替换一次新建 Fork 的 `main`。日后升级使用普通 merge/push，不再强推。

### 2026-10-21 基线验证

- 前端测试 626 项通过、1 项跳过，类型检查与 Vite 构建通过。
- 相关 Rust 测试 230 项通过，Release 构建及 app 签名校验通过；不是整个 Rust workspace 的全量测试。
- 本次 app：`dist/local-build-20261021-fork-baseline/Codex++.app`。已启动此路径的进程，确认其 `manager.start`；管理页无推广，本地服务与 Codex 调试连接正常。
- 上一版 app：`dist/local-build-20261016-usage-no-promotions/Codex++.app`，以及 `/Applications/Codex++.app` 均保留。
- 本次仅整理现有定制，没有合并上游新版；未重新逐项实测状态栏和旧皮肤场景，相关回归测试已通过。

### 2026-10-21 升级 v1.10.0

- 合并提交 `1b6fe0b4`，上游正式标签提交 `85f9117f`；个人用量补丁退役，去推广保留。
- 前端 716 项通过、1 项跳过；类型检查和 Vite 构建通过。
- 整个数据 crate 测试 290 项通过、2 项忽略；相关核心测试 205 项通过；不是整个 workspace 的全量测试。
- Release 构建和签名校验通过。固定 app `dist/local-build/Codex++.app` 已启动；“关于”页显示 1.10.0，管理页无推广，服务和调试连接正常，57321 的监听者为新管理进程。
- 固定实例使用 `dist/local-build/state`，从原状态复制并保留原目录；运行期 IPC socket 不复制。旧 app 与原状态可用于回退，原先两个构建均有 `.keep` 保护。
- 官方 Codex 窗口的自动化读取被平台安全策略拒绝，因此本轮未截图验收实际状态栏，也未切换旧皮肤。官方用量候选库回归测试和前端状态栏生命周期测试通过；用户可在当前 Codex 会话确认实际读数。
- 用量查询是 CDP bridge 路由，不是 helper 的裸 HTTP 路由；直接 POST `/thread-usage-live` 的 HTTP 404 不代表桥接接口故障。

### v1.12.1：上游合并与 TPS 口径

正式 Release 为 `v1.12.1`，从 v1.10.0 合并并保留个人去推广定制；官方用量实现继续使用上游版本。升级前恢复标签为 `local/pre-update-v1.12.1-20261028`。

前端测试 828 项通过、1 项跳过；类型检查及 Vite 构建通过。数据 crate 测试 305 项通过、2 项忽略；相关核心测试 208 项通过。Release 构建与签名校验通过，固定 app 已启动，“关于”页显示 1.12.1；管理页无推广，后端和调试连接正常。官方 Codex 窗口自动化访问此前被平台拒绝，实际状态栏读数仍需用户确认。

固定实例的旧二进制、Info.plist 和状态备份在 `dist/upgrade-v1.12.1/`；状态副本不包含 `updates/` 下载缓存和运行期 socket，原状态目录保留。`/Applications/Codex++.app` 也保留，可作为旧版启动入口。固定 bundle 的 Info.plist 按仓库约定保留，Finder 中的包版本可能仍为 1.10.0，应用“关于”页显示实际程序版本 1.12.1。

用量栏 TPS 使用同一 `turn_id` 内相邻 `token_count` 事件的会话累计输出差，除以事件时间差，取最近最多 3 个有效区间的算术平均，并四舍五入显示。只接受 0.5 至 120 秒的正增量区间；轮次标记缺失或只有一次调用时可能显示 `--`。该值包含两次事件间的工具执行、等待及生成时间，是日志估算的吞吐，不是模型纯解码速度，也不是按总耗时加权的整轮平均。

### 2026-10-31 升级 v2.1.4

- 合并正式标签 v2.1.4，提交 `f1e4bb4f`，去推广定制保留，官方用量实现沿用上游。
- 前端 1164 项通过、1 项跳过，类型检查与 Vite 构建通过；数据模块 288 项通过、2 项忽略；相关核心和主题测试 209 项通过。测试采用官方新的 `tests/all/` 结构，不是整个 workspace 全量测试。
- Release 构建、签名校验通过；固定 app 已启动，侧栏显示 v2.1.4，新管理进程持有 57321，后端状态 ok，管理页无推广。现有 Codex 直连配置保留，没有自动导入供应商池或启用网关接入。首次升级显示新版引导，留给用户查看。
- 固定 bundle 原先缺失，按仓库规则从 /Applications/Codex++.app 恢复后只替换二进制；保留其 Info.plist、LSEnvironment 和已有 state。
- 回退标签 `local/pre-update-v2.1.4-20261031`，交付标签 `local/v2.1.4-no-promotions-20261031`；旧二进制、状态与配置备份在 `dist/upgrade-v2.1.4/`。官方 Codex 状态栏和其他新增功能没有逐项实测。

### 2026-11-04 升级 v2.2.0

- 合并上游稳定标签 v2.2.0，合并提交 `8a3c5eef`，界面验收补充修复 `22294629`；保留新版首页、拓展体系及官方用量实现。移除首页赞助商推荐、供应商池推广提示、推广取数和对应页面注册，并清除首页悬停文案残留。
- 前端 1534 项通过、2 项跳过；TypeScript 检查及 Vite 构建通过。数据模块 309 项通过、2 项忽略；核心相关测试 227 项通过（assets 10、ads 9、CDP 170、主题 19、拓展页面 5、内置拓展迁移 11、用量栏设置 3），不是整个 workspace 的全量测试。
- Xcode 许可问题经用户处理后解除；Release 构建、签名校验、固定开发实例启动通过。实际检查首页、供应商池及本地拓展列表：无推广，官方用量状态栏和请求状态条处于启用状态。
- `/Applications/Codex++.app` 已更新、签名并启动，包版本和界面均显示 2.2.0，后端健康返回 ok；正式安装版无测试目录或 guard 端口覆盖，使用 `~/.codex-session-delete/`，不迁移开发测试数据。现有 Codex 继续直连，没有自动导入网关供应商。
- 旧正式 app 为 `dist/upgrade-v2.2.0/app-before-formal/Codex++.app`；正式状态备份为同目录 `state-before-formal/`，不含更新下载缓存和运行期 socket。开发实例也有独立 app、状态备份。配置和备份不入 Git。
- 恢复源码标签 `local/pre-update-v2.2.0-20261104`，交付标签 `local/v2.2.0-no-promotions-20261104`。本轮未访问官方 Codex 窗口，未逐项验证其实际状态栏读数及其他新增功能；没有为验收重启用户正在使用的官方 Codex。

### 2026-11-04：仅增强模式切换修复

- 修复提交 `fc83b235`：模式切换只读取已保存的设置和版本号，通过 `load_settings(skipLocalProviderImport: true)` 跳过自动导入本机供应商；旧调用仍按原逻辑执行供应商初始化，不放宽供应商导入的凭据校验。读取失败或版本冲突时仍不提交模式。
- 新增回归模拟缺少 API Key 的自动导入失败场景，验证模式切换成功、保留最新版本号和供应商快照；前端 1535 项通过、2 项跳过，类型检查、Vite 和 Release 构建通过。
- 固定开发实例实际切换通过，已更新并启动 `/Applications/Codex++.app`。正式设置页显示「只用增强功能」，正式状态 `relayProfilesEnabled=false`，Codex 的 config.toml 和 auth.json 与操作前逐字节一致。正式目录仍为 `~/.codex-session-delete/`，旧 app 和状态备份在 `dist/fix-enhance-mode-20261104/`。
- 本次不涉及核心 Rust 行为，沿用上一轮核心与数据测试证据；未重新执行整个 Rust workspace 测试。

### 2026-11-06 升级 v2.3.1

- 合并正式标签 v2.3.1，提交 `91cdd054`。保留去推广和仅增强模式切换修复，采用上游使用模式持久保存功能；正式目录 `~/.codex-session-delete/`，`managerAgentFocus=enhance`、`relayProfilesEnabled=false`。
- 前端 1648 项通过、2 项跳过；类型检查、Vite 构建通过；数据模块 503 项通过、2 项忽略；相关核心回归 227 项通过（assets 10、ads 9、CDP 170、主题 19、拓展页面 5、内置拓展 11、用量栏设置 3）。不是整个 workspace 的全量测试。
- Release 构建、签名及固定开发实例启动验收通过。已更新 `/Applications/Codex++.app`，实际运行版本与包版本均为 2.3.1，无测试环境覆盖，后端健康 ok，首页无推广、仅增强模式保持。正式版初次显示白页，刷新管理页后正常显示；没有重启官方 Codex。
- 旧正式 app 与状态备份分别为 `dist/upgrade-v2.3.1/app-before-formal/Codex++.app` 和 `state-before-formal/`；开发实例也有独立备份，均不包含更新缓存和运行期 socket。
- 源码恢复标签 `local/pre-update-v2.3.1-20261106`，交付标签 `local/v2.3.1-no-promotions-verified-20261106`（原 `local/v2.3.1-no-promotions-20261106` 提前指向验收文档提交，不含升级代码，勿用于构建）。未逐项实测官方 Codex 的状态栏读数及所有上游新功能。

### 2026-11-16 升级 v2.6.10

- 上游稳定版 v2.6.10 已合并，保留去推广与仅增强模式修复；上游新增的使用模式持久保存也一并采用。合并候选 `e494d086`，最终 main 合并后已安装验收。
- 前端 2090 项通过、2 项跳过；TypeScript、Vite、数据与核心定制回归通过；Release 构建通过。相关核心结果：assets 10、ads 9、CDP、主题、拓展页面、内置拓展、用量设置均通过。
- `/Applications/Codex++.app` 已更新为 v2.6.10，后端健康，首页无推广，正式配置目录 `~/.codex-session-delete/` 保持不变，`managerAgentFocus=enhance`、`relayProfilesEnabled=false` 保持不变。旧 app 与状态在 `dist/upgrade-v2.6.10/`。
- 恢复标签 `local/pre-update-v2.6.10-20261116`，交付标签 `local/v2.6.10-no-promotions-verified-20261116`。未逐项实测官方 Codex 状态栏和所有新增功能。

### 2026-11-17 升级 v2.7.1

- 合并正式标签 v2.7.1，候选提交 `6e1a2c07`。上游仍保留推广取数，仍存在仅增强模式读取设置触发供应商自动导入的问题，且未包含 CDP 不确定状态保护；三组个人定制均保留。
- 新版拓展市场、设置分组导航、供应商 / 远程控制 / 任务入口保留；只去掉推广页面及入口。重新组装 55 个注入分片。
- 前端 2264 项通过、2 项跳过；TypeScript 与 Vite 构建通过。数据模块 535 项通过、2 项忽略。相关核心测试 262 项通过：资源 10、自动接管 21、端口探测 12、广告 9、注入桥接 172、主题 19、拓展页面 5、内置拓展 11、用量设置 3。不是整个 Rust workspace 全量测试。
- Release 构建、签名、固定开发实例启动和实际首页渲染验收通过。已更新 `/Applications/Codex++.app`，包版本和运行版本 2.7.1，后端健康、管理页五项健康检查正常。正式版没有测试目录覆盖，继续使用 `~/.codex-session-delete/`；`managerAgentFocus=enhance`、`relayProfilesEnabled=false` 保持。未退出或重启用户正在使用的官方 Codex。
- 上一版正式 app：`dist/upgrade-v2.7.1/app-before-formal/Codex++.app`；正式状态备份 `state-before-formal/`，开发实例另有独立备份，排除更新下载缓存和运行期 socket。
- 恢复标签 `local/pre-update-v2.7.1-20261117` 指向升级前 main；交付标签 `local/v2.7.1-no-promotions-verified-20261117`。未逐项实测官方 Codex 中的用量读数、新任务面板或远程聊天助手。

### 2026-11-30 升级 v2.9.0

- 合并上游正式标签 v2.9.0。保留去推广和 Codex 自动接管的 CDP 不确定状态保护；额外移除新版供应商目录的赞助商预设。Claude 接管仍用原来的进程探测，不套用 Codex 的 CDP 判据。
- 上游已移除「只用增强功能」选择器，旧切换补丁随其退役。正式状态继续使用 `~/.codex-session-delete/`，既有供应商切换仍关闭；没有从开发目录迁入设置，也没有改写原版 Codex 的配置和登录文件。
- 可安装源码 `41932056`。前端 2598 项通过、1 项跳过，TypeScript 检查通过；[macOS Actions](https://github.com/cxin3813/CodexPlusPlus/actions/runs/46335863590) 通过设置集成与 Codex／Claude 接管回归，生成 Apple Silicon／Intel 通用 DMG。未在本机编译 Rust。
- DMG 与正式包通过签名校验；固定开发包用独立验收状态启动通过。正式版 `/Applications/Codex++.app` 已启动，包版本和后端均为 2.9.0，后端返回 `ok`。实际注入界面及用量读数未逐项验收。
- 回退源码标签 `local/pre-update-v2.9.0-20261130`，验收源码标签 `local/v2.9.0-no-promotions-verified-20261130`。旧正式包与状态备份、通用 DMG 位于 `dist/upgrade-v2.9.0/`；备份排除更新下载缓存和运行期 socket。

### 2026-12-07 升级 v2.9.7

- 合并上游正式标签 v2.9.7（合并提交 `e11d134e`），保留去推广和 Codex 自动接管的 CDP 不确定状态保护，并与上游新增的 `endpoint_available_with_timeout` 后台恢复探测接口合并兼容；`pr-build.yml` 保留上游 Windows x64/arm64 矩阵及新增的 `linux-pacman` 作业，同时保持 `macos_only` 过滤，并在 `macos-dmg` 作业补上 `sherpa-onnx` 预构建缓存清理（`2906fd35`）与 `cdp::endpoint_tests::` 回归。
- 可安装源码 `2906fd35`。本地前端单测 2657 项通过、2 项跳过，Native Fast 27 项通过，TypeScript 检查与 Vite 构建通过；[macOS Actions](https://github.com/cxin3813/CodexPlusPlus/actions/runs/47730876808) 通过设置集成、Codex／Claude 接管与 CDP 端点探测回归，生成 Apple Silicon／Intel 通用 DMG。未在本机编译 Rust。
- DMG、正式包 `/Applications/Codex++.app` 及同步更新二进制的固定开发包 `dist/local-build/Codex++.app` 均通过签名校验。正式版 `/Applications/Codex++.app` 已启动（无测试环境覆盖，继续使用 `~/.codex-session-delete/`），包版本和运行版本均为 2.9.7，常驻 helper `127.0.0.1:57321` `/backend/status` 正常返回；原版 Codex 的 `config.toml` 和 `auth.json` 与升级前逐字节一致。实际注入界面及用量读数未逐项验收。
- 回退源码标签 `local/pre-update-v2.9.7-20261207`，验收源码标签 `local/v2.9.7-no-promotions-verified-20261207`。旧正式包、正式状态、开发包二进制、Codex 配置备份及通用 DMG 位于 `dist/upgrade-v2.9.7/`；备份排除更新下载缓存和运行期 socket。

### 2026-12-12 升级 v2.9.11

- 上游在 v2.9.7 之后重写了全量 Git 历史（替换 15 个文件中的旧邮箱文本），因此以本地 `v2.9.7` 为精确基线对重写后的上游标签 `v2.9.11`（`ffb5f5c10`，本地隔离标签 `upstream-v2.9.11`）执行三方合并，并生成双亲合并提交 `58e8c8faa`（保留 `main` 既有历史不断裂，同时接通上游新历史供后续升级正常 merge）。完整保留应用内去推广、Codex CDP 三态/4 MiB 保护及 `pr-build.yml` macOS 构建定制，同步调整上游新增的 `sponsor-conversion.test.ts` 中对 `App.tsx` 推广缓存的断言，并重新生成 `01-i18n-en.generated.js` 与组装 `renderer-inject.js`。
- 可安装源码 `58e8c8faa`。本地前端单测 2730 项通过、2 项跳过，Native Fast 27 项通过，TypeScript 检查与 Vite 构建通过；[macOS Actions](https://github.com/cxin3813/CodexPlusPlus/actions/runs/48905317870) 通过设置集成、Codex／Claude 接管与 CDP 端点探测回归，生成 Apple Silicon／Intel 通用 DMG。未在本机编译 Rust。
- DMG、正式包 `/Applications/Codex++.app` 及同步更新二进制的固定开发包 `dist/local-build/Codex++.app` 均通过签名校验。正式版 `/Applications/Codex++.app` 已启动（无测试环境覆盖，继续使用 `~/.codex-session-delete/`），包版本和运行版本均为 2.9.11，常驻 helper `127.0.0.1:57321` `/backend/status` 返回 `ok`，CDP 桥接已就绪；原版 Codex 的 `config.toml` 和 `auth.json` 与升级前逐字节一致。实际注入界面及用量读数未逐项验收。
- 回退源码标签 `local/pre-update-v2.9.11-20261212`，验收源码标签 `local/v2.9.11-no-promotions-verified-20261212`。旧正式包、正式状态、开发包二进制、Codex 配置备份及通用 DMG 位于 `dist/upgrade-v2.9.11/`；备份排除更新下载缓存和运行期 socket。

### 2026-12-21 升级 v2.9.13

- 标准三方合并上游最新正式稳定版 v2.9.13（`fbae25c00`，合并提交 `df0901839`；另有预发布版 `v2.9.14-beta.2` 未选用）。完整保留应用内去推广、Codex CDP 三态/4 MiB 保护与 `pr-build.yml` macOS 构建定制；与上游 `cdp.rs` 共用 deadline 预算、`launcher.rs` compat 参数校验、`codexPlusNavEntrySpecs` 统一侧栏入口及原生路由历史兼容合并，同步修正 `cdp.rs` 分段超时单测的三态断言（`a2a1e18f5`）并重新生成 `01-i18n-en.generated.js` 与组装 `renderer-inject.js`。
- 可安装源码 `a2a1e18f5`。本地前端单测 2922 项通过、2 项跳过，Native Fast 33 项通过，TypeScript 检查与 Vite 构建通过；[macOS Actions](https://github.com/cxin3813/CodexPlusPlus/actions/runs/50704394267) 通过设置集成、Codex／Claude 接管与 CDP 端点探测回归，生成 Apple Silicon／Intel 通用 DMG。未在本机编译 Rust。
- DMG、正式包 `/Applications/Codex++.app` 及同步更新二进制的固定开发包 `dist/local-build/Codex++.app` 均通过签名校验。正式版 `/Applications/Codex++.app` 已启动（无测试环境覆盖，继续使用 `~/.codex-session-delete/`），包版本和运行版本均为 2.9.13，常驻 helper `127.0.0.1:57321` `/backend/status` 返回 `ok`，CDP 桥接已就绪；原版 Codex 的 `config.toml` 和 `auth.json` 与升级前逐字节一致。实际注入界面及用量读数未逐项验收。
- 回退源码标签 `local/pre-update-v2.9.13-20261221`，验收源码标签 `local/v2.9.13-no-promotions-verified-20261221`。旧正式包、正式状态、开发包二进制、Codex 配置备份及通用 DMG 位于 `dist/upgrade-v2.9.13/`；备份排除更新下载缓存和运行期 socket。

### 2026-12-25 升级 v2.9.19

- 标准三方合并上游最新正式稳定版 v2.9.19（`0f04f14ea`，合并提交 `9727cb3fd`；另有预发布版 `v2.9.20-beta.6` 未选用）。完整保留应用内去推广（含移除默认主题 `promoTitle`/`promoSub`/`promoUrl`）、Codex CDP 三态/4 MiB 保护（并与上游 `#3788` `session_owned`、`wait_for_existing_app_target` 重试逻辑整合，同步对齐 `auto_takeover` 单测 `ce0cca122`），以及 `pr-build.yml` macOS 构建定制（新增可选 `macos_runner` 输入 `37651e207` 以在 `macos-15` 队列受限时手动切换 runner）。重新生成简繁英注入翻译（`01-i18n-en.generated.js`、`01-i18n-tw.generated.js`）并重新组装 68 个分片的 `renderer-inject.js`。
- 一并修复 Codex 会话诊断的侧栏标题遮罩异常（偶发 `--codex-session-title-max-width: 24px` / `--codex-session-title-mask: 136px`）与右侧操作按钮重叠问题（`assets/inject/renderer-inject/80-session-share.js`、`90-action-groups.js`、`apps/codex-plus-manager/src/session-action-layout.test.ts`）：
  - `syncActionGroupLayouts` 跳过隐藏或未完成布局的行/按钮组（`rowRect.width < 48 || rowRect.height < 12 || groupRect.width <= 0 || groupRect.height <= 0`）及异常终测结果，清除残留错误变量且不再错误锁定 `codexActionLayoutStable = "true"`，待行恢复可见后自动自愈。
  - `nativeActionButtonsFromRow` 限定仅识别行右半区紧凑按钮，防止标题含「置顶 / archive / pin / 归档」字样时被误判。
  - 交互时（`pointerenter` / `focusin` 下一帧）与侧栏容器 `ResizeObserver` 监测到行宽或右侧原生按钮占用宽度变化时自动重测布局，消除原生置顶/归档按钮动态挂载造成的重叠。
- 可安装源码 `ce0cca122`。本地全量前端单测（含新增 `session-action-layout.test.ts` 回归与 `claude-page-injection.test.ts` 回环用例）、Native Fast 回归、浏览器检查器 bundle 校验、TypeScript 检查与 Vite 生产构建均通过；[macOS Actions](https://github.com/cxin3813/CodexPlusPlus/actions/runs/51721186092) 通过设置集成、Codex／Claude 接管与 CDP 端点探测回归，生成 Apple Silicon／Intel 通用 DMG。未在本机编译 Rust。
- DMG 与正式包 `/Applications/Codex++.app` 均通过 `codesign --verify --deep --strict`、双架构（`x86_64 arm64`）与无 `LSEnvironment` 校验。正式版 `/Applications/Codex++.app` 已启动（PID `72929`，继续使用 `~/.codex-session-delete/`），包版本和运行版本均为 `2.9.19`，常驻 helper `127.0.0.1:57321` `/backend/status` 返回 `ok`；原版 Codex 的 `config.toml` 和 `auth.json` 与升级前 SHA-256 逐字节一致。实际注入界面及用量读数留待用户在应用内复核。
- 回退源码标签 `local/pre-update-v2.9.19-20261225`，验收源码标签 `local/v2.9.19-no-promotions-verified-20261225`（指向可安装源码 `ce0cca122`）。旧正式包、正式状态、Codex 配置备份及通用 DMG 位于 `dist/upgrade-v2.9.19/`；备份排除更新下载缓存和运行期 socket。

## 当前补丁与已退役补丁

### 用量：采用官方实现

原个人补丁 `1f1b6716` 已在合并 v1.10.0 时退役，生产代码与存储测试使用官方版本，不再维护另一套用量定位逻辑。

官方正式版：[v1.10.0](https://github.com/BigPizzaV3/CodexPlusPlus/releases/tag/v1.10.0)，提交 `85f9117f`。

- `5126bfde`：用量查询遍历候选库，以只读方式定位 rollout，修复首库无目标记录便查询失败的问题，兼容 WSL 路径并保留失败诊断。
- `438d5ec6`（#2550）：修复切换会话时的状态栏位置、缓存和过期请求回写问题。
- 官方回归测试 `crates/codex-plus-data/tests/usage_candidate_db.rs` 覆盖首库无记录、坏库/空路径/文件缺失不遮挡后续健康记录、重复记录选择稳定、全部候选失败时报告错误。

**2026-10-21 用户已确认采用官方规则**：按候选库顺序取第一个可读记录，不再优先取更新时间最新的记录；遇到坏库可继续找健康库，仅在没有可读目标且存在候选故障时报告聚合错误。“找不到记录”和“空路径”采用官方综合诊断文本，不再保证原个人补丁的两种固定文案。

对照实验保留在本机 `dist/upgrade-v1.10.0/official-usage-tests.log`：官方实现通过原始故障场景；旧个人测试中有 4 项因最新记录优先、严格坏库策略及诊断文案差异失败。经上述确认后撤掉这些额外规则测试，采用官方回归测试，未修改官方代码来迁就旧规则。

### 应用内去推广

`custom: 移除推荐入口及推广取数`（`2127df5a`）：

- 移除管理页和 Codex 注入页的推广入口、页面、启动取数；默认广告接口返回空列表，保留响应契约。
- 默认主题不带推广；旧设置和导入主题只在渲染副本中滤掉推广字段，不改写用户保存的数据。
- 保留功能拓展、市场入口，以及已发布的拓展常量名；旧 sponsor tab 请求回到主页。
- 主要测试：前端 `no-promotions.test.ts`、`renderer-inject.test.ts`、`panel-layout.test.ts`、`tool-sidebar-startup.test.ts`，Rust 的 `ads`、`cdp_bridge`、`dream_skin` 和旧主题渲染测试。

这是个人策略，随上游变化维护。范围是应用内推广，不删除上游 README、网站或许可证中的内容。

## 更新前先保存可用状态

在仓库根目录执行：

```bash
git status --short
git remote -v
git fetch upstream --tags
git log --oneline main..upstream/main
```

工作区有未提交改动时先停下：按用途保存自己的改动，其他人的改动另行协调，不自动 stash、reset 或全量提交。不要只看版本号就更新。

选好目标后，审阅差异并保存更新前标签（以下版本号仅为示例）：

```bash
UPSTREAM_REF=v1.9.0  # 替换为本次已经审阅的上游标签或提交
git diff --stat main "$UPSTREAM_REF"
git diff main "$UPSTREAM_REF" -- crates/codex-plus-data/src/storage.rs crates/codex-plus-core/src/ads.rs crates/codex-plus-core/src/assets.rs apps/codex-plus-manager/src/App.tsx assets/inject/renderer-inject
BEFORE_TAG="local/pre-update-$(date +%Y%m%d-%H%M%S)"
git tag -a "$BEFORE_TAG" -m '更新前的个人可用版本'
git push origin "$BEFORE_TAG"
git merge --no-ff "$UPSTREAM_REF"
```

小更新直接维护 `main`；大版本或预期冲突较多时，从当前 `main` 开 `codex/update-版本号`，验收后合回。合并中决定暂不升级，可执行 `git merge --abort`。不要为通过测试而删掉仍需保留的定制断言。

## 验证、构建，再切换

```bash
git diff --check
cd apps/codex-plus-manager
npm test
npm run check
npm run vite:build
cd ../..
cargo test -p codex-plus-data
cargo test -p codex-plus-core --lib assets::tests
cargo test -p codex-plus-core --test all ads::
cargo test -p codex-plus-core --test all cdp_bridge::
cargo test -p codex-plus-core --test all dream_skin::
cargo build --release -p codex-plus-manager
```

修改注入分片时先运行 `node scripts/assemble-renderer-inject.mjs`，将分片、manifest 和组装产物一起提交。若 sherpa-onnx 下载报 `SOCKS feature disabled`，且环境已有可用的 HTTP/HTTPS 代理，仅对当前 Cargo 命令清除 `ALL_PROXY` 和 `all_proxy`，保留 HTTP/HTTPS 代理；不修改依赖或全局代理配置。

macOS 本地实例遵循 v1.10.0 的固定 bundle 约定：`dist/local-build/Codex++.app`。不再每次创建新的任务/日期目录或更换 bundle id。

首次缺少固定 bundle 时，从已有完整 app 复制，更新 Info.plist 的版本号，并设置 LSEnvironment：

- `CODEX_PLUS_STATE_DIR=<仓库>/dist/local-build/state`
- `CODEX_PLUS_MANAGER_GUARD_PORT=63122`
- `CODEX_PLUS_LAUNCHER_GUARD_PORT=63123`

首次迁移可复制当前设置和运行快照到固定实例的 state 目录；原状态保留，后续不重复覆盖已有测试配置。涉及配置或数据库迁移时，先将相应状态单独备份，备份不入 Git。

构建后，先备份固定 bundle 的旧二进制，退出对应旧管理进程，再用 `target/release/codex-plus-plus` 替换 `Contents/MacOS/CodexPlusPlus`；保留 Info.plist、LSEnvironment 和 state。保持现有 Info.plist 不变；程序版本以应用“关于”页为准，Finder 的 bundle 版本字段可能仍显示旧值。随后：

```bash
codesign --force --deep --sign - "dist/local-build/Codex++.app"
codesign --verify --deep --strict "dist/local-build/Codex++.app"
open "dist/local-build/Codex++.app"
```

确认存活进程路径是固定 `.app`，且 `dist/local-build/state/codex-plus.log` 有该进程的 `manager.start`。仅有启动记录不够：单实例保护可能写完记录便退出。不要退出官方 Codex 或清理会话数据。

历史构建清理仅使用 `node scripts/prune-local-builds.mjs --apply`。保留用于回退的构建先放 `.keep` 标记，防止被清理；其余历史构建移入废纸篓，可恢复。本次升级保留原先两个可用 app，未删除。

实际验收：

1. 新旧会话的状态栏均能显示用量，实时与历史接口正确，异常不会假装无数据。
2. 管理页、Codex 导航栏无推广；开启皮肤、载入旧主题也不重新出现推广。
3. Codex++ 和拓展入口仍能使用。

通过后提交合并后的必要修复，打新的 `local/…` 可用版本标签，普通推送 `main` 和该标签。记录标签、app 路径、验证结果；不要把 `.app`、本地配置、日志或凭据提交到源码仓库。

## 回退

- 运行版本：退出新版 Codex++，打开保留的上一版 `.app`。版本标签仅保存源码，不能代替本机二进制备份。
- 合并尚未完成：`git merge --abort`。
- 合并已经推送：在工作区干净时，对对应 merge commit 执行 `git revert -m 1 <合并提交>`，重新测试并提交回退；不要强推改写共享历史。若合并后还有修复提交，一并评估其依赖。
- 若某次升级涉及用户配置或数据库迁移，升级前另存对应数据备份；仅换回旧 `.app` 不保证能撤销数据迁移。不要删除会话、身份数据或配置来回退。

官方 Codex 更新不会覆盖个人去推广提交，但可能改变数据库或界面结构，需要兼容性复测。Codex++ 应用内更新源当前仍指向原作者的安装包；本 Fork 不配置自动同步、自动发布或自建更新服务。
