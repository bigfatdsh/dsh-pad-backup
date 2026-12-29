# 用户备份 · 手机（dsh-go）适配版

把 GitHub 上 [bigfatdsh/dsh-user-backup](https://github.com/bigfatdsh/dsh-user-backup)（2026-11-17 快照，25 个插件的桌面版 desktop profile）还原到这台手机的 dsh-go 上，并按 **Android + proot + 原生 Flutter 界面 + DSH 0.3.0-rc.2** 重做了取舍与适配。

- 备份原环境：DSH 0.2.2-rc.3 · macOS arm64 · Node 24 · profile `desktop`
- 本机环境：dsh-go App 2.3.3 · DSH 0.3.0-rc.2 · Node 24.22.3 · Android 17 / OPPO 平板 OPD2515（arm64, proot）· profile `web`
- 结果：**17 个插件**（另 3 个内置 bundle + 1 个宿主 UI 扩展）全部装载成功，体检全绿（compose 校验 + `plugin_doctor` 21/21）

## 一、装了什么

| 插件 | 版本 | 作用 | 手机上的形态 |
|---|---|---|---|
| dsh-exec-optimizer | 2.2.0 | 并行 / 重试 / 截断 / 按需加载 / 防复读 | 全功能 |
| @alanzhao/dsh-memory-lite | 2.4.2-adapted.1 | 跨会话 Markdown 记忆 + 5 个记忆工具 | 工具全功能；标题栏胶囊属于网页端 |
| dsh-plugin-fast | 1.0.0 | 一次调用装插件 + 体检（`plugin_install_fast` / `plugin_doctor`） | 全功能（已修手机版路径探测） |
| dsh-session-cost | 1.4.0 | 本轮 / 本会话花费、峰谷价 | 数据随会话；展示在网页端 |
| dsh-tool-token-optimizer | 1.7.0 | 工具结果落盘前压缩（省 token） | 全功能 |
| dsh-cookie-guard | 1.0.0 | 清理登录 Cookie 累积，防 Web UI 打不开 | 全功能（网页模式下最有用） |
| dsh-context | 0.99.1 | Context 标签页、`/context` 命令、上下文看板 | 命令与工具可用；标签页在网页端 |
| dsh-univer-office | 0.8.3 | Univer 文档 / 表格 / 幻灯片工具（`.univer` 与 xlsx/docx/pptx 导入导出） | 全功能；预览截图需要 Chromium，这台没装 |
| dsh-univer-turbo | 1.1.0 | 把 14 个 `univer_*` 收成一个 `univer` 门面 + 结果压缩 | 全功能 |
| dsh-whale-widget | 0.4.3 | 右下角余额 / 用量小鲸鱼挂件 | 只在网页模式可见 |
| dsh-pet | 0.4.14 | 桌宠：网页内宠物、余额气泡、碎碎念、陪你聊天 | 网页模式可见；桌面窗口与托盘自动跳过 |
| dsh-pet-bibo-voice | 0.1.1 | 给桌宠加「哔哔啵啵」语音（bibo/fish，本地合成） | 全功能，不联网不调 TTS |
| dsh-wpac | 0.10.0 | WPAC 预设（W/P/A/C 四要素先补全再交付） | 预设 + `wpac` 技能 |
| @local/dsh-task-progress | 0.6.1 | 请求进度：输入框上方一条进度条 + 估算百分比（有清单按清单算，没有按平均耗时估） | 网页端可见；纯浏览器插件，三端同一份代码 |
| dsh-phone-turbo | 1.1.0 | 手机操控提速：过期元素自动改指最新屏幕、屏幕文本无损压缩、截图去重 | 全功能（只作用于 `mcp__phone__*`） |
| dsh-custom-skill | 0.2.1 | 自定义规矩本：按模型 / 思考深度 / 工作区 / 预设 / 任务类型 / 关键词逐条把规矩送进每轮系统提示 | 设置页与侧栏面板只在网页模式；原生界面不渲染 |

| dsh-ds-learn | 0.24.0 | DeepSeek Learn 学习工作台：学习区、题库、错题库、测验、知识树、DSH 工作区绑定、跨平台导入与导入质量（DOCX 表格 / PDF 两栏 / GBK·UTF-16 / Android 两遍上传）+ 导师预设 `ds-learn-tutor` | 网页端侧栏 `DS Learn`；原生界面用 `ui.json` 的 `sidebar.panellist` 座位（island），快捷胶囊「学习台」打开网页版 |

> 备份只收录**当时实际开启**的插件；没开的一律删掉（`dsh-ths`、`@local/dsh-local-lite-preset` 已卸载，源码留在 `/root/开发/`）。

加载顺序（bundle 层顺序 = 覆盖顺序）：

```
@deepseek-ai/dsh-base
@deepseek-ai/dsh-web-app
@deepseek-ai/dsh-experimental-voice-input-bundle
dsh-exec-optimizer
@alanzhao/dsh-memory-lite
dsh-plugin-fast
dsh-session-cost
dsh-tool-token-optimizer
dsh-cookie-guard
dsh-univer-office
dsh-univer-turbo
dsh-wpac
dsh-context
dsh-whale-widget
dsh-pet
dsh-pet-bibo-voice
dsh-phone-turbo
@local/dsh-task-progress
dsh-custom-skill
dsh-ds-learn
@deepseek-ai/dsh-client-ui-exec-host
```

## 二、舍掉了什么，为什么

| 插件 | 取舍原因 |
|---|---|
| dsh-fish 0.6.1 | 你同意舍弃（大肥鱼本体，桌面 / B站 / 微信链路） |
| dsh-fish-memory 0.1.0 | 同上；它的 patch 里还写死了 `/Users/yangletian/...` 三处路径 |
| dsh-yishi-whale 0.4.26-whale.1 | 你同意舍弃（跨会话记忆只挂 whale-lean 预设） |
| dsh-optimizer 4.8.0 | 2026-12-02 从本机 profile 移除（输出精简 / 推理 auto 与 exec-optimizer 重叠），备份同步为不含 |
| dsh-ths 0.19.1 | 本机开发的同花顺桥接插件（`link:/root/开发/dsh-ths`），按你的要求不进备份 |
| dsh-orb 0.2.0 | Electron 桌面悬浮球，149 MB，手机没有桌面环境 |
| dsh-computer-use-turbo 1.0.0 | 面向桌面 Computer Use（截图/键鼠）；手机上走 MCP 手机操控，链路不同 |
| dsh-sd-bridge-mac 1.0.0 | macOS 本地 A1111 桥，手机上既没有 webui 也没有模型 |
| dsh-sd-turbo 1.0.0 | 依赖上面的 SD 桥 |
| dsh-wechat-media 1.6.3 | iLink 微信桥：要扫码登录，且它的精简预设挂着 fish 的 whale-lean，鱼没了链路就断 |
| dsh-wechat-media-turbo 0.1.0 | 同上（鲸鱼娘人设 preset） |
| dsh-bili-scroll 2.2.0 | 需另装约 84 MB 本地依赖（Python 环境 / 转写）、B 站扫码登录，还要一条版本豁免；手机上收益低于维护成本 |
| dshmarket 1.73.20 | 网页版可视化插件市场；App 自带插件面板 |

> `dsh-bili-scroll` 想加回来是可以的：`dsh plugin --profile web add dsh-bili-scroll@2.2.0` + 在 `compatibility.json` 里给 `0.2.2-rc.1` 开豁免 + 扫码登录。

## 三、做了哪些适配（不是照抄）

1. **profile 换名**：备份写给 `desktop`，本机只有 `web`；bundle 列表、`dsh plugin --profile` 全部改成 `web`。
2. **插件落位改造（关键）**：备份用 `link:` 指向仓库外目录，实测这样装载 memory-lite 会直接
   `ERR_MODULE_NOT_FOUND: @deepseek-ai/schemastery` —— 宿主包只对 **profile 目录内**的插件做解析映射。
   现在 8 个仓库内插件都复制到 `~/.dsh/profiles/web/vendor/`，再用 `link:` 安装，解析链落在 profile 里。
3. **dsh-plugin-fast 手机版修复**（两处）：
   - `profileDir()` 只认 `desktop`、依赖 Electron 环境变量 → 补 `web` 探测、`DSH_HOME`、以及「从插件自身位置向上找带 `dsh.profile` 的 package.json」。
   - `hostModuleRoots()` 只找 `app.asar` 里的宿主 node_modules → 补「从 `argv[1]` / `DSH_ENTRY` 向上找 `node_modules`」，手机版宿主在 `/opt/dsh/node_modules`。修完体检从 3 个误报变成 0。
4. **dsh-wpac 预设重生成**：它的工具面是从标准预设手抄的，本机 DSH 是 rc.1，抄来的列表里有一个本机不存在的
   `@deepseek-ai/dsh-tool-office`。跑 `scripts/adapt-tools.mjs --source <本机 standard.patch.yml> --write` 重新对齐（33 行，去掉那一行），其余与本机 standard 一致。
5. **wpac 技能落地**：`~/.dsh/skills/wpac`（SKILL.md 21 KB），preset 里点名的技能目录因此可用。
6. **memory-lite 手机调参**：后台抽取从默认 50 回合 / 30 分钟放宽到 **80 回合 / 45 分钟**，工具 schema 走精简档 —— 手机上省电、省 token；其余默认（记忆根 `~/.agent-memory`、peer 按工作目录推导）不变。
7. **沿用备份的运行时设置**：`~/.dsh/optimizer.json`（`concise: true`）与 `~/.dsh/exec-optimizer.json`（`resultCap:false / cacheSafe / lazyTools / autoCompact`）。
8. **版本豁免没照抄**：备份的 `compatibility.json` 写的是 `0.2.1-rc.3`，在 rc.1 上无效；需要豁免的两个包（bili-scroll / plugin-fast）一个没装、一个本身没有 `engines` 约束，所以干脆不写豁免文件，少一处升级就会失效的坑。
9. **桌宠按手机改配置**：这台没有图形显示（`DISPLAY` 空），dsh-pet 会自己跳过桌面 helper，改用网页内宠物 —— 日志里就是「未检测到图形显示环境…已跳过桌面宠物，浏览器内宠物不受影响」。另外把 `size` 从 462 调到 200、`display` 改成 `web`、边距改成 8/56（贴手机网页宽度），碎碎念从 300 秒放宽到 1800 秒（`eventsRefreshSec.whisper`，全局段），余额刷新 900 秒、梦话 3600 秒 —— 手机上少调模型、少耗电。
10. **体检不再误报网页依赖**：dsh-pet 声明了 `react` / `react-dom` / `@deepseek-ai/dsh-client-*` 这类 peer，桌面版从 app.asar 取，手机版由网页端模块图提供。给 `plugin_doctor` 加了判定：`dsh.client.platform === 'web'` 的插件，这些依赖算「宿主提供」，不再报成必炸项。
11. **登录态照旧不还原**：微信 / B 站 / SD 模型 / 记忆文件本来就不在备份里，恢复后仍是空的。

## 四、验证

- `dsh --profile web --dump-config`：组合通过，`memory-lite` 覆盖行已生效（写入的是 80/45 + schemaMinimal）
- `plugin_doctor`：`ok: true`，16 个 bundle（3 内置 + 13 安装）无缺失 import / peer
- 用 profile 副本在隔离 `DSH_HOME` 启动 `dsh web`：**零** `did not activate` 警告（有插件导入失败时 DSH 一定会打这条）
- `~/.dsh/skills` 里已出现 `wpac`

## 五、生效与自检

**要重启引擎才完整生效** —— bundle 只在引擎启动时装载。当前会话里只热加载了一部分，工具注册不完整。

重启入口：`设置 › 插件` 里会提示「需要重启引擎」，点它即可（会中断进行中的回复）。然后按这三条自检：

1. 对 Agent 说「跑一下 plugin_doctor」→ 应返回 `ok: true`、16 个 bundle；
2. `设置 › 插件 › 已安装` 里能看到新装的 13 个插件；只适用网页版的几个（session-cost / context / memory-lite 的面板）要按页面提示点「显示网页版插件」才列出来；
3. 对 Agent 说「记住：我在用手机」→ 应调用 `remember`（memory-lite），文件落到 `~/.agent-memory/`。

看到 `wpac模式` 预设、技能列表里有 `wpac`，就说明预设和技能都到位了。

## 六、回滚与重装

```bash
# 重装这套适配（会自动快照现有配置）
node restore.mjs --dry-run
node restore.mjs

# 列快照 / 回滚
node rollback.mjs --list
node rollback.mjs --yes
```

回滚会还原 `package.json` / `cordis.patch.yml`、卸载这 9 个插件、删掉 `vendor/`，但**不动**你的 `optimizer.json`、`exec-optimizer.json`。

## 七、已知限制

- **界面归界面**：session-cost 的花费行、context 的 Context 标签页、memory-lite 的标题栏胶囊都长在网页端（`网页模式` / :3080 能看到）；Flutter 原生界面只显示工具与命令的结果。工具层不受影响。
- **宠物只在网页模式**：dsh-go 的原生 Flutter 界面不渲染网页宠物，宠物、它的余额气泡和碎碎念气泡要在网页模式里看；桌面独立窗口 / 托盘在这台机器上不可用（无图形环境，插件自己跳过）。
- **碎碎念会花 token**：每次生成是一次模型调用，已从 5 分钟一次放宽到 30 分钟一次；嫌多就在 `~/.dsh/dsh-pet/main-config.jsonc` 把 `whisperEnabled` 改 `false`。
- **vendor 是冻结副本**：插件版本锁在这里，不会自己跟着 npm 更新；DSH 升级后要重跑 `restore.mjs`，wpac 还要再跑一次 `adapt-tools.mjs`。
- **记忆是新的**：`~/.agent-memory` 从空开始，要重新攒。

## 八、全面体检与修复（2026-11-19）

这一轮不改插件取舍，只把「装着的 14 个」逐个跑过测试与自检，并把体检自动化。结论：**17 个 bundle 全部装载，组合树 / 模块解析 / 覆盖行 / client 入口全部通过；修掉 2 个会随设备不同而失败的问题，清掉 658 个 macOS 垃圾文件。**

### 体检结果

| 项 | 结果 |
|---|---|
| `plugin_doctor` | `ok: true`，17 个 bundle，0 缺失 import / peer |
| 组合树（含 App 的 5 个启动 `--patch`） | 221 行、213 个模块引用，全部可解析，无重复 id |
| profile 的 3 条覆盖（模型 / memory-lite / welcomeNotice） | 全部命中真实 row id |
| 插件自带测试 | exec-optimizer / optimizer / pet-bibo-voice / tool-token / univer-turbo / cookie-guard / wpac 全过；session-cost 修后 64/64 |
| client 入口 | 10 个声明 `dsh.client` 的插件都有入口文件，`verify-client-bundle` 通过 |
| 隔离启动 | 独立 `DSH_HOME` + 随机端口启动，零激活失败 |

### 修了什么

1. **dsh-session-cost 的测试重放会 OOM（真问题）**。`decodeSessionFile` 按 zstd 魔数扫描每个帧起点、再从该起点解压到文件尾；手机上的会话是几百个拼接帧（当前 4 个会话 107–809 帧），内存按「帧数 × 文件大小」涨，800 帧那个直接吃满 2 GB 堆。改成整缓冲一次解压（Node 的 zstd 会顺序读完所有拼接帧），测试从 OOM 变成 64/64、269 ms。只动测试辅助函数，不改运行时代码。
2. **dsh-wpac 的自检在 dsh-go 上永远「跳过 / 失败」（适配问题）**。`verify.mjs` 与 `adapt-tools.mjs` 只认桌面 / iOS 的引擎位置（`nodejs-project`、`app.asar`），不认识 dsh-go 的 `/opt/dsh`：于是找不到 `yaml`、读不到 standard，报「找不到 yaml 包」「没有 Loader 行」两个假失败，工具面是否过期也永远没人查。把 `/opt/dsh` 加进引擎根后，`verify.mjs` 全过，`adapt-tools.mjs` 能对宿主 standard 做真实比对：**116 行工具面一致**。
3. **清垃圾**：vendor 与 payload 里 658 个 AppleDouble `._*`（含 `.DS_Store`）删掉；原始 `backup/` 快照不动。这些文件会让打包、glob、diff 产生噪声，1.3 MB 白占。

### 架构：一条命令体检

新增 `verify.mjs`，装完 / 升级后跑：

```sh
node verify.mjs --profile web
# 连带 App 的启动覆盖一起查（手机上的真实组合）：
node verify.mjs --profile web \
  --patch /etc/dsh-app/dsh-web.patch.yml --patch /opt/dsh-app/speech.patch.yml \
  --patch /opt/dsh-app/auth/auth.patch.yml --patch /opt/dsh-app/search.patch.yml \
  --patch /opt/dsh-app/phone/phone.patch.yml
```

它检查的是「真正会被加载的那棵树」：`dsh --dump-config` → 每个 bundle 可解析、client 入口存在、组合树每个 name 可解析、无重复 id、profile 覆盖行命中、无 `._` 垃圾。`restore.mjs` 最后会自动跑一遍；失败会打印 `✗` 行并以非零退出。

### 分层与所有权（避免两套逻辑打架）

| 层 | 谁负责 | 手机上的取值 |
|---|---|---|
| 模型选择 | profile `agent-default-model` | deepseek-flash / reasoning high |
| 工具结果大小 | `dsh-tool-token-optimizer`（最终 1,600 字符） | exec-optimizer 的 8,192 只是「落盘上限」，实测不冲突 |
| 并行 / 重试 / 防复读 / JSON 压缩 | `dsh-exec-optimizer` | 6 个 Default 开；按需加载、自动压缩关 |
| 精简化 / 推理 auto / 花费预警 | `dsh-optimizer` | 四个 Default 都关，只留设置面板，避免和第二套逻辑抢同一请求 |
| 会话花费数字 | `dsh-session-cost`（投影） | 数据随会话；展示在网页端 |
| 记忆 | `@alanzhao/dsh-memory-lite` | 80 轮 / 45 分钟、schemaMinimal |
| 上下文看板 | `dsh-context` | 网页端标签页；`/context` |
| 文档 / 表格 / 幻灯片 | univer-office + univer-turbo | 单一 `univer` 门面；PDF / 截图依赖 Chromium，本机没有，会明确报 BROWSER_UNAVAILABLE |
| 预设 | `dsh-wpac` | 23 行工具面与 standard 同步 |

升级 DSH 后的固定动作：`restore.mjs`（会自检）→ 重启引擎 → `plugin_doctor`。wpac 若报工具面过期，再跑 `node vendor/dsh-wpac/scripts/adapt-tools.mjs --write`。

### 仍然存在的限制（不是这次能修的）

- **网页端 UI 在原生界面不可见**：花费行、Context 标签页、记忆胶囊、桌宠、鲸鱼挂件都长在 Harness Web UI；Flutter 原生界面只显示工具与命令结果。要原生可见，得另写 dsh-go 原生插件（胶囊 / 状态条 / 面板），那是另一个工程。
- **univer 的 PDF / 截图 / SVG 文字测量需要本机 Chromium**：Android proot 里没有可用的 Chrome（Chrome for Testing 不提供 linux-arm64，Ubuntu 的 chromium 是 snap 包）。相关工具会报明确错误，其余表格 / 文档 / 幻灯片编辑不受影响。
- **vendor 是冻结副本**：不会跟 npm 自动更新；升级 DSH 后按上面的固定动作重跑。

## 九、wpac 0.8.4（本轮升级）

上游 `bigfatdsh/dsh-wpac` 的 main 与 npm 都还停在 **0.8.3**（最后提交 2026-11-15，没有 0.8.4 的 tag / release / 包）。这份 0.8.4 是「0.8.3 + dsh-go 适配修复」的本地版本，不是从上游下载的。

改了什么：

- `verify.mjs` / `adapt-tools.mjs` 的引擎根加 `/opt/dsh`，但排在候选最后：桌面版存在时仍用桌面引擎，不会被 dsh-go 抢走；自检不再误报「找不到 yaml」「没有 Loader 行」，并能真正比对宿主 standard（116 行一致）。
- `install-skill.mjs` 复制技能时过滤 `._*` / `.DS_Store`，不再把 macOS 垃圾带进 `~/.dsh/skills/wpac`。
- 自检输出里打印它实际使用的引擎根，换设备一眼能看出找错位置。
- README 补 dsh-go 的安装步骤。
- 版本号 0.8.4，CHANGELOG 增 0.8.4 段。

升级前做了这些检查，全过后才替换：

- `verify.mjs` 全部通过（含手机端渲染断言）
- `adapt-tools.mjs --check`：116 行工具面与 standard 一致
- `test-mobile.mjs` / `test-flow.mjs` / `test-review.mjs` / `smoke.mjs` 全过
- `plugin_doctor`：17 个 bundle，0 缺失
- `dsh --dump-config`：预设行在，组合通过
- 隔离 `DSH_HOME` 冷启动：零激活失败
- 只改了 5 个文件（package / CHANGELOG / README / 2 个脚本），`lib/client.js` 与工具面未动

已推送到 `bigfatdsh/dsh-wpac` 的 `main`（6 个文件：package / CHANGELOG / README / verify / adapt-tools / install-skill）。**`cordis.patch.yml` 没有推**——手机这份为 rc.1 去掉了 `tool-office`，桌面 main 那份是 rc.3 的工具面，推上去会把 PC 的预设改坏；发布时用远端 patch 做了隔离。

回滚：`/root/workspace/backups/dsh-wpac-0.8.3-20261119-211928.tgz`，解到 `vendor/` 覆盖即可。

## 十、工具结果优化 1.1.0 + wpac 0.9.0（2026-11-23）

### dsh-tool-token-optimizer 1.1.0

上游这版是「同样预算、信息更全、可恢复」：长行不再切成伪行、尾段不会只剩两个字符、说明行的
`lines a-b` 与 `M lines` 对得上、多文本块不再突破预算、被丢掉的报错会点名；新增把裁掉的中段
落盘，说明行给出可直接 `read` 的路径。

手机侧只改了一处设备预算，其余完全沿用上游：

- `recovery` 开（spill），`recoveryTtlHours` 168 → **72**，`recoveryMaxMB` 200 → **64**。
- 这条覆盖写在 profile 的 `cordis.patch.yml`，不写进 vendor；`restore.mjs` 会按 id upsert
  这段覆盖，所以从 1.0.x 备份恢复也能拿到新字段。
- 运行时 90 个测试通过、21 个跳过（需要真实会话的用例）；落盘/去重/清理单独验过。

### dsh-wpac 0.9.0

上游新增「总体意见」、修了多余的『其他（你填）』选项、弹窗 toast / 轮询 / 快捷键的稳定性；
0.8.4 的 `/opt/dsh` 引擎根适配已并入上游。手机侧只做工具面回退：

- 上游 `cordis.patch.yml` 是 rc.3 的 123 行（含 `tool-office`），本机 rc.1 没有这个包；
  用 `adapt-tools.mjs --write` 重新同步成 **120 行**（116 行 standard + persona/tools 等 4 行），
  再 `--check` 确认一致。
- 技能重装到 `~/.dsh/skills/wpac`（SKILL.md 21,328 字节）。
- `verify`、`smoke`、`test-mobile`、`test-flow`、`test-review` 全过；preset 弹窗在窄屏仍是竖排铺满。

### 验证与生效

- `plugin_doctor`：17 个 bundle，0 缺失；`verify.mjs`：全部通过，4 条覆盖全部命中。
- `dsh --dump-config`：token 优化器的手机预算已写入，wpac 预设行在。
- 隔离 `DSH_HOME` 冷启动：零激活失败。
- **这次改了运行时 `lib/`，要重启一次引擎才完整生效**（设置 › 插件 › 需要重启引擎）。

回滚：

- `dsh-tool-token-optimizer` → `/root/workspace/backups/dsh-tool-token-optimizer-1.0.16-20261123-185220.tgz`
- `dsh-wpac` → `/root/workspace/backups/dsh-wpac-0.8.4-20261123-185231.tgz`

## 十一、2026-12-02 更新（不装 ths）

- 同步本机最新代码：`dsh-plugin-fast` 修了「网页端提供的依赖被误判成缺失」的问题（`lib/installer.mjs`），其余 8 个自带插件与上次一致。
- 按你的要求剔除 `dsh-ths`（同花顺桥接，本机是 `link:/root/开发/dsh-ths`）：payload 与 `restore.mjs` 清单里都没有它，将来重装也不会带回来。
- `dsh-optimizer` 同日从本机 profile 移除，备份同步为 **13 个插件**（3 个内置 + 13 个安装 = 16 个 bundle）。
- 验证：`verify.mjs` 全部通过；payload 解包后与 `~/.dsh/profiles/web/vendor/` 逐字节一致，只少了 `dsh-optimizer`。

## 十二、2026-12-05 更新（请求进度）

- 新增 `@local/dsh-task-progress@0.1.0`（`link:/root/开发/dsh-task-progress`，已公开到 [bigfatdsh/dsh-task-progress](https://github.com/bigfatdsh/dsh-task-progress)）：模型处理请求时，在输入框正上方显示一条进度条和「约 42%」。
- 它是**单次请求**的完成度估计，不是任务清单：没有条目、没有清单；只读会话快照里的 `running`，按「已运行时间 ÷ 该会话历次请求平均耗时」估算，每完成一轮用真实耗时回填，同会话越用越准；运行中封顶 97%，结束才 100%，随后收起。
- 纯浏览器插件：不嗅探 UA，按容器宽度两档自适应（560 / 420px），只用主题令牌，iOS / Android / Windows 同一份代码。
- 备份内容：`payload/dsh-task-progress/`（12 个文件，不含 `.git`），`restore.mjs` 的 `VENDORED` 与 `BUNDLES` 末尾各加一行，安装后仍排在最后、不影响其它插件的覆盖顺序。
- 仍然不装 `dsh-ths`（按你的要求）与 `dsh-phone-turbo`（手机操控用，备份里原本没有；需要时再加）。
- 验证：`payload.tar.gz` 解包后与 `/root/开发/dsh-task-progress` 逐字节一致；`node verify.mjs` 组合树检查通过。

## 十三、2026-12-14 更新（custom-skill + 镜像备份）

- 新增 `dsh-custom-skill@0.2.1`（`bigfatdsh/dsh-custom-skill`）：宿主侧只注入 `systemPrompt`，每轮按条件把规矩拼成一段；另有 `/dsh-custom-skill/api/*` 路由、设置页与侧栏面板。**手机上的入口**：`设置 › 界面 › 首页 = 网页`，再进设置里的「自定义 Skill」；原生 Flutter 界面不渲染 web client 插件（与 session-cost / context 一致）。规矩库在 `~/.dsh/custom-skill/skills.json`，属于用户数据，不进备份。
- 新增 `dsh-phone-turbo@1.1.0`：原先只是 `link:/root/开发/dsh-phone-turbo` 的本机件，这次把源码收进 `payload/dsh-phone-turbo/` 一起备份。
- `@local/dsh-task-progress` 0.1.0 → **0.4.1**（有任务清单时按清单估算请求进度）。
- 清掉 `dsh-optimizer` 在 `vendor/` 与 `node_modules/` 的残留（两处都已不在 bundles 里，也不在依赖里）。
- **备份规则改成镜像**：`MANIFEST.json` 的 `plugins` 就是「打包时实际开启的全部第三方插件」；`restore.mjs` 默认删除清单外的第三方插件（`KEEP` 白名单里的 `dsh-ths`、`@local/dsh-local-lite-preset` 不动），`vendor/` 里清单外的目录也一并清掉。想保留目标机上已有的其它插件，加 `--no-prune`。
- **修一个真实的坑**：`dsh plugin add` 会把 profile 的 `node_modules/@deepseek-ai` 宿主包映射当多余依赖删掉，之后 `dsh-context` / `dsh-univer-office` / `dsh-pet` 一启动就 `ERR_MODULE_NOT_FOUND`。restore 现在在安装后自动重建这条软链（指向引擎根，默认 `/opt/dsh`，可用 `DSH_ENGINE_ROOT` 覆盖）。
- 验证：`node restore.mjs --dry-run` 与独立 `DSH_HOME` 下实跑通过；`node verify.mjs` 组合树全绿；`plugin_doctor` 19/19；隔离启动（独立 `DSH_HOME` + 端口 3911）零激活失败，`GET /dsh-custom-skill/api/health` 返回 `{"ok":true}`，设置页客户端 bundle 出现在首页的插件清单里。
- **没开的不留**：`dsh-ths`（同花顺桥接）与 `@local/dsh-local-lite-preset` 都只在 `dependencies` 里、不在 `bundles` 里（等于没加载），已从 `profiles/web` 卸载，源码仍留在 `/root/开发/` 下。`restore.mjs` 的白名单 `KEEP` 现在是空的，还原就是纯镜像。


## 十四、2026-12-28 更新（DSH 0.3.0-rc.2 / dsh-go 2.3.3）

- 引擎升级后全面核对 17 个开启插件的上游：`dsh-context` 0.99.1、`dsh-pet` 0.4.14、`dsh-whale-widget` 0.4.3、`dsh-univer-office` 0.8.3（原生支持 0.3.0，不再需要 0.7.0-dsh030 fork）、`dsh-exec-optimizer` 2.2.0、`dsh-session-cost` 1.4.0、`dsh-tool-token-optimizer` 1.7.0、`dsh-univer-turbo` 1.1.0、`dsh-wpac` 0.10.0、`dsh-pet-bibo-voice` 0.1.1、`dsh-task-progress` 0.6.1、`dsh-custom-skill`/`dsh-phone-turbo`/`dsh-cookie-guard` 核对后保持。
- `memory-lite` 0.4.1-adapted.1 → **2.4.2-adapted.1**：上游 2.4.2 的 `bulletLines` 已修 `- -` 与重复行；本地只保留 `summaryOf` 的摘要归一化补丁。
- `wpac` 0.10.0 的工具面用 `scripts/adapt-tools.mjs --write` 重生成（宿主没有 `tool-office`；152 行，`--check` 一致）。
- `dsh-plugin-fast` 静态 import 检查改为跳过 >1 MB 的打包产物（`univer-office` 0.8.3、`ds-learn` client 的文档/模板字符串会被误报）；体检在引擎重启后生效。
- 新增 `dsh-ds-learn@0.9.0`：上游要求 `engines.dsh >=0.3.0-rc.5`，本机 0.3.0-rc.2；已把引擎声明放宽到 `>=0.3.0-rc.2 <0.4.0` 试装，隔离启动无激活警告。以 tarball 安装（依赖随装），备份放进 `payload/dsh-ds-learn-0.9.0.tgz`，`restore.mjs` 用 `dsh-ds-learn@file:` 安装。
- `local-task-progress` 原生插件 0.1.0：`engines.dsh` 从 `<0.3.0-0` 放宽到 `>=0.2.1-rc.2 <0.4.0`，并纳入备份 `payload/native/`。
- 平板 UI：新增 `dsh-go/ui.json`（严格 JSON，检查器通过）：主题跟随系统；输入框上方快捷胶囊「学习台 / 总结 / 压缩」；`plugins.seats` 把 `dsh-ds-learn` 的 `sidebar.panellist` 部分设为 `island`。注意当前 App 只接线 `theme.mode`、`composer.quickActions`、`hide.pluginCapsule`、`plugins.seats`；`density` / `shortcuts` / `header` 等只校验未接线。已把这份 ui.json 放进 `settings/ui.json`，还原时若目标不存在则补上。
- 备份：`MANIFEST.json` 的 `dsh` 改为 `0.3.0-rc.2`，`plugins` 17 项，新增 `files`（ds-learn tarball）与 `native`；`restore.mjs` / `rollback.mjs` 同步更新；`verify.mjs` 全绿；payload 重建（含 ds-learn tgz 与原生插件）。


## 十五、2026-12-28 DS Learn v0.22.0 更新（工作区绑定）

- 上游：`bigfatdsh/dsh-ds-learn` 分支 `feat/workspace-binding-v0.22.0`（0.22.0，含 v0.19/v0.21 的提交；`main` 仍是 0.9.0）。本机从 0.9.0 升到 v0.22.0。
- 适配：`engines.dsh` 从 `>=0.3.0-rc.5 <0.4.0` 放宽为 `>=0.3.0-rc.2 <0.4.0`（本机 DSH 0.3.0-rc.2）；其余代码不改。
  - v0.22 用到的槽位（`main` / `sidebar.panellist` / `conversation.hero.agentPreset` / `conversation.session.header.actions` / `conversation.hero.options` / `conversation.header.leading`）在 rc.2 宿主中都存在。
  - 工作区绑定用宿主 `workspaceRegistry`（rc.2 有 `create` / `get` / `list` / `resolveByPath`），对缺失能力有降级处理（`WORKSPACE_UNAVAILABLE` / `registry_unavailable`）。
  - 导师预设工具面仍是 33 项自有 + 30 项宿主标准装配。
  - 7 个 npm 依赖版本未变；以 tarball 安装（`file:`），备份换为 `payload/dsh-ds-learn-0.22.0.tgz`。
- 界面：`ui.json` 不变（主题 / 快捷胶囊「学习台、总结、压缩」/ `sidebar.panellist: dsh-ds-learn → island`）。DS Learn 的 `main` 面板可在 App「全部功能 › 插件」或对话详情「插件」页签以网页岛打开。
- 验证：`scripts/check.mjs` 45 项通过；全量测试 428 项中 410 通过、13 失败（缺 devDependencies typescript/esbuild + PDF fixture 环境，非运行兼容问题）、5 跳过；补 `src` 后 `workspace-binding.test.mjs` 8/8 通过；隔离启动无 warning；`plugin_doctor` 21/21；`--dump-config` 退出 0。
- 备份：`MANIFEST.json`（`dsh-ds-learn@0.22.0`、`files` 指向新 tgz）、`restore.mjs` 的 TARBALLS 文件名、payload 均已更新；`verify.mjs` 全绿。


## 十六、2026-12-28 DS Learn v0.23.0 更新（跨平台导入）

- 上游：`bigfatdsh/dsh-ds-learn` 分支 `feat/cross-platform-import-v0.23.0`（0.23.0，包含 v0.22 的工作区绑定）；`main` 仍停在 0.9.0。本机从 0.22.0 升到 v0.23.0。
- 适配：`engines.dsh` 从 `>=0.3.0-rc.5 <0.4.0 || >=0.4.0-rc.1 <0.5.0` 放宽为 `>=0.3.0-rc.2 <0.4.0`（本机 DSH 0.3.0-rc.2）；其余代码不改。
  - 跨平台导入改用纯 WASM/JS（`@hyzyla/pdfium`、`utif`、`bmp-js`、`heic-decode`、`pngjs`）与宿主 `officeKit`；rc.2 宿主有 `officeKit.convert()` / `officeKit.discoverRuntime()`，PDFium 在本机 arm64/proot 下可直接加载。
  - 槽位与 v0.22 相同（`main` / `sidebar.panellist` / `conversation.hero.agentPreset` / `conversation.session.header.actions` / `conversation.header.leading`），rc.2 均存在。
  - 依赖新增 5 个（随 tarball 由 pnpm 安装）；备份换为 `payload/dsh-ds-learn-0.23.0.tgz`，恢复时需联网安装这些依赖。
- 界面：`ui.json` 不变；DS Learn 的 `main` 面板从 App「全部功能 › 插件」或对话详情「插件」页签以网页岛打开。
- 验证：`scripts/check.mjs` 56 项通过；跨平台导入 + 工作区绑定测试 34/34（补上依赖解析后；裸跑失败的 12 项只是源码软链导致找不到 pdfium 等依赖）；隔离启动无 warning；`plugin_doctor` 21/21；`--dump-config` 退出 0。
- 备份：`MANIFEST.json`（`dsh-ds-learn@0.23.0`、`files` 新 tgz）、`restore.mjs` TARBALLS、payload 已更新；`verify.mjs` 全绿。


## 十七、2026-12-29 DS Learn v0.24.0 更新（导入质量 + Android/Windows 适配）

- 上游：`bigfatdsh/dsh-ds-learn` 分支 `feat/import-quality-cross-platform-v0.24.0`（0.24.0，包含 v0.22 工作区绑定与 v0.23 跨平台导入）；`main` 仍停在 0.9.0。本机从 0.23.0 升到 v0.24.0。
- 适配：`engines.dsh` 放宽为 `>=0.3.0-rc.2 <0.4.0`（本机 DSH 0.3.0-rc.2）；其余代码不改。
  - 新内容：统一题型-答案契约、Word 表格 / PDF 两栏 / 集中答案区与章节题号解析、文件内容签名与 GBK/UTF-16 解码、默认质量后检、Android 两遍流式分块上传。
  - 依赖与 v0.23 相同；宿主 `agentPresets.presetForSession`、`officeKit`、`workspaceRegistry` 在 rc.2 均存在；用到的槽位不变。
  - 备份换为 `payload/dsh-ds-learn-0.24.0.tgz`。
- 界面：`ui.json` 不变；导入/学习面板在 App 里仍从「全部功能 › 插件」或对话详情「插件」页签以网页岛打开。
- 验证：`scripts/check.mjs` 58 项通过；导入质量 + 跨平台 + 工作区测试 **75/76**（唯一失败是上游夹具 `test/fixtures/import-quality/windows-answer-key.txt` 被仓库 `.gitattributes` 的 `* text=auto eol=lf` 归一成 LF，而测试期望 CRLF，属上游夹具自身问题，不影响运行）；隔离启动无 warning；`plugin_doctor` 21/21；`--dump-config` 退出 0。
- 备份：`MANIFEST.json`（`dsh-ds-learn@0.24.0`、`files` 新 tgz）、`restore.mjs` TARBALLS、payload 已更新；`verify.mjs` 全绿。
