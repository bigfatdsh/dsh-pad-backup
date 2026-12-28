#!/usr/bin/env node
/**
 * restore.mjs —— 把「bigfatdsh/dsh-user-backup 手机适配版」装进 dsh-go 的 web profile。
 *
 * 用法：
 *   node restore.mjs --dry-run     # 只打印会做什么
 *   node restore.mjs               # 真正写文件（需要完整文件权限，别用沙箱 shell）
 *
 * 前提：DSH 已经启动过一次，~/.dsh/profiles/web 存在。
 * 装完要重启 App（引擎只在启动时装载 bundle）。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, cpSync, rmSync, lstatSync, realpathSync, symlinkSync, readdirSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = dirname(fileURLToPath(import.meta.url))
const dry = process.argv.includes('--dry-run')
const DSH_HOME = process.env.DSH_HOME || join(homedir(), '.dsh')
const profileName = process.env.DSH_PROFILE || 'web'
const profile = join(DSH_HOME, 'profiles', profileName)

/** 手机适配后的加载顺序：优化层 → 记忆 → 预设 → 界面 */
const VENDORED = [
  'dsh-exec-optimizer',
  '@alanzhao/dsh-memory-lite',
  'dsh-plugin-fast',
  'dsh-session-cost',
  'dsh-tool-token-optimizer',
  'dsh-cookie-guard',
  'dsh-univer-turbo',
  'dsh-wpac',
  'dsh-pet-bibo-voice',
  'dsh-phone-turbo',
  '@local/dsh-task-progress',
  'dsh-custom-skill',
]
const NPM = ['dsh-univer-office@0.8.3', 'dsh-context@0.99.1', 'dsh-whale-widget@0.4.3', 'dsh-pet@0.4.14']
/** 以 tarball 安装的插件：依赖要一起装（link: 不会装子依赖）。 */
const TARBALLS = [{ name: 'dsh-ds-learn', file: 'dsh-ds-learn-0.9.0.tgz' }]
/** dsh-go 原生插件（$DSH_HOME/dsh-go/plugins）。 */
const NATIVE = ['local-task-progress']
/** 白名单：留空 = 纯镜像，清单外的第三方插件一律删掉。想保某件本机私有插件，把名字加进来。 */
const KEEP = []
/** bundle 层顺序：优化 → 记忆 → 文档 → 预设 → 界面（univer-turbo 必须在 univer-office 之后） */
const BUNDLES = [
  'dsh-exec-optimizer',
  '@alanzhao/dsh-memory-lite',
  'dsh-plugin-fast',
  'dsh-session-cost',
  'dsh-tool-token-optimizer',
  'dsh-cookie-guard',
  'dsh-univer-office',
  'dsh-univer-turbo',
  'dsh-wpac',
  'dsh-context',
  'dsh-whale-widget',
  'dsh-pet',
  'dsh-pet-bibo-voice',
  'dsh-phone-turbo',
  '@local/dsh-task-progress',
  'dsh-custom-skill',
  'dsh-ds-learn',
]
const BASE = ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', '@deepseek-ai/dsh-experimental-voice-input-bundle']

const log = (...a) => console.log(...a)

/** 在 profile patch 里按 id 替换/追加一段顶层 override，保留其它条目。 */
function upsertOverride(text, id, block) {
  const lines = text.split('\n')
  const idLine = lines.findIndex((line) => line.startsWith(`- id: ${id}`))
  const blockLines = block.replace(/^\n+/, '').replace(/\s*$/, '').split('\n')
  if (idLine === -1) return text.replace(/\s*$/, '\n') + blockLines.join('\n') + '\n'
  // 连同紧贴在上面的注释一起替换，否则每跑一次 restore 就多一行注释。
  let start = idLine
  while (start > 0 && lines[start - 1].startsWith('#')) start -= 1
  let end = idLine + 1
  while (end < lines.length && !lines[end].startsWith('- id: ')) end += 1
  return [...lines.slice(0, start), ...blockLines, '', ...lines.slice(end)].join('\n').replace(/\n{3,}/g, '\n\n')
}

const run = (cmd, args, cwd) => {
  log(`$ ${cmd} ${args.join(' ')}`)
  if (dry) return ''
  return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

if (!existsSync(join(profile, 'package.json'))) {
  console.error(`找不到 profile：${profile}（先启动一次 App）`)
  process.exit(1)
}

// 0. 快照
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const snapshot = join(profile, `.user-backup-${stamp}`)
log(`快照 → ${snapshot}`)
if (!dry) {
  mkdirSync(snapshot, { recursive: true })
  for (const f of ['package.json', 'cordis.patch.yml', 'compatibility.json']) {
    if (existsSync(join(profile, f))) cpSync(join(profile, f), join(snapshot, f))
  }
}

// 1. 插件放进 profile/vendor/（必须在 profile 内，宿主包才解析得到）
const vendorDir = join(profile, 'vendor')
if (!dry) mkdirSync(vendorDir, { recursive: true })
for (const name of VENDORED) {
  const dirName = name.includes('/') ? name.split('/')[1] : name
  const src = join(root, 'payload', dirName)
  const dst = join(vendorDir, dirName)
  log(`复制 ${dirName} → ${dst}`)
  if (!dry) {
    cpSync(src, dst, { recursive: true, force: true })
  }
}

// 1b. tarball 插件（ds-learn）：连同依赖一起安装
for (const { file } of TARBALLS) {
  const src = join(root, 'payload', file)
  const dst = join(vendorDir, file)
  log(`复制 ${file} → ${dst}`)
  if (!dry && existsSync(src)) cpSync(src, dst)
}

// 1c. dsh-go 原生插件（App 从 $DSH_HOME/dsh-go/plugins 读取）
const nativeDir = join(DSH_HOME, 'dsh-go', 'plugins')
for (const name of NATIVE) {
  const src = join(root, 'payload', 'native', name)
  const dst = join(nativeDir, name)
  if (!existsSync(src)) {
    log(`跳过原生插件 ${name}（备份里没有）`)
    continue
  }
  log(`复制原生插件 ${name} → ${dst}`)
  if (!dry) {
    mkdirSync(nativeDir, { recursive: true })
    cpSync(src, dst, { recursive: true, force: true })
  }
}

// 2. pnpm 安装（link: 指向 profile 内的 vendor 副本）
const specs = [
  ...VENDORED.map((n) => {
    const dirName = n.includes('/') ? n.split('/')[1] : n
    return `link:${join(vendorDir, dirName)}`
  }),
  ...TARBALLS.map(({ name, file }) => `${name}@file:${join(vendorDir, file)}`),
  ...NPM,
]
run('dsh', ['plugin', '--profile', profileName, 'add', ...specs], root)

// 2b. 镜像清理：清单外的第三方插件一律删掉（KEEP 里的本机私有件除外）
if (!process.argv.includes('--no-prune')) {
  const p = JSON.parse(readFileSync(join(profile, 'package.json'), 'utf8'))
  const managed = new Set([
    ...VENDORED,
    ...TARBALLS.map((t) => t.name),
    ...NATIVE,
    ...NPM.map((s) => s.replace(/@[^@/]+$/, '')),
    ...BASE,
    ...KEEP,
  ])
  const stale = Object.keys(p.dependencies || {}).filter((n) => !managed.has(n))
  if (stale.length) {
    log(`清理清单外插件：${stale.join(', ')}`)
    if (!dry) run('dsh', ['plugin', '--profile', profileName, 'remove', ...stale], root)
  } else {
    log('清理清单外插件：无')
  }
}

// 2c. 宿主包映射：pnpm 会把它当成多余依赖删掉，重启引擎前必须补回来
const engineCandidates = [
  process.env.DSH_ENGINE_ROOT,
  '/opt/dsh',
  (() => { try { return dirname(dirname(realpathSync(execFileSync('which', ['dsh'], { encoding: 'utf8' }).trim()))) } catch { return '' } })(),
].filter(Boolean)
const hostPkgRoot = engineCandidates.map((c) => join(c, 'node_modules', '@deepseek-ai')).find((d) => existsSync(d))
if (!hostPkgRoot) {
  console.warn('⚠ 找不到引擎的 @deepseek-ai 包目录，跳过宿主包映射（重启后插件可能 ERR_MODULE_NOT_FOUND）')
} else {
  const linkPath = join(profile, 'node_modules', '@deepseek-ai')
  let current = ''
  try { current = realpathSync(linkPath) } catch { current = '' }
  if (current === realpathSync(hostPkgRoot)) {
    log('宿主包映射：已就绪')
  } else {
    log(`宿主包映射：node_modules/@deepseek-ai → ${hostPkgRoot}`)
    if (!dry) {
      if (existsSync(linkPath) || lstatSync(linkPath, { throwIfNoEntry: false })) rmSync(linkPath, { recursive: true, force: true })
      symlinkSync(hostPkgRoot, linkPath, 'dir')
    }
  }
}

// 2d. vendor 里清单外的目录也清掉（镜像语义，避免旧副本被误装）
if (!process.argv.includes('--no-prune') && existsSync(vendorDir)) {
  const keepDirs = new Set([
    ...VENDORED.map((n) => (n.includes('/') ? n.split('/')[1] : n)),
    ...TARBALLS.map((t) => t.file),
  ])
  for (const entry of readdirSync(vendorDir)) {
    if (!keepDirs.has(entry) && !KEEP.includes(entry)) {
      log(`删除 vendor/${entry}（不在清单）`)
      if (!dry) rmSync(join(vendorDir, entry), { recursive: true, force: true })
    }
  }
}

// 3. bundle 顺序（bundle 层的顺序就是覆盖顺序）
if (!dry) {
  const p = JSON.parse(readFileSync(join(profile, 'package.json'), 'utf8'))
  const extra = BUNDLES
  const keep = (p.dsh?.profile?.bundles || []).filter((n) => !BASE.includes(n) && !extra.includes(n))
  p.dsh ??= {}
  p.dsh.profile ??= {}
  p.dsh.profile.bundles = [...BASE, ...extra, ...keep]
  writeFileSync(join(profile, 'package.json'), JSON.stringify(p, null, 2) + '\n')
  log(`bundles: ${p.dsh.profile.bundles.length} 个`)
}

// 4. 插件设置：只补缺失，不覆盖用户改过的
for (const [file, target] of [
  ['optimizer.json', join(DSH_HOME, 'optimizer.json')],
  ['exec-optimizer.json', join(DSH_HOME, 'exec-optimizer.json')],
  ['ui.json', join(DSH_HOME, 'dsh-go', 'ui.json')],
]) {
  if (existsSync(target)) {
    log(`保留已有 ${target}`)
    continue
  }
  if (!existsSync(join(root, 'settings', file))) {
    log(`跳过 ${file}（备份里没有这份配置）`)
    continue
  }
  log(`写入 ${target}`)
  if (!dry) {
    mkdirSync(dirname(target), { recursive: true })
    cpSync(join(root, 'settings', file), target)
  }
}

// 5. profile 覆盖层：手机适配只写这一层，vendor 里保留上游默认值
const patchFile = join(profile, 'cordis.patch.yml')
let patchText = existsSync(patchFile) ? readFileSync(patchFile, 'utf8') : ''
if (!patchText.includes('id: memory-lite')) {
  const block = `
# ── 手机适配层（bigfatdsh 用户备份还原后加的本地覆盖）──
- id: memory-lite
  name: "@alanzhao/dsh-memory-lite"
  config:
    defaultPeer: dsh-web
    extraction:
      windowTurns: 80
      idleTimeoutMin: 45
    tools:
      schemaMinimal: true
`
  log(`追加 memory-lite 覆盖 → ${patchFile}`)
  patchText = upsertOverride(patchText, 'memory-lite', block)
  if (!dry) writeFileSync(patchFile, patchText)
} else {
  log('memory-lite 覆盖已存在，跳过')
}

// 5b. 工具结果落盘：上游 1.1.0 默认 200 MB / 7 天，手机收紧到 64 MB / 72 小时。
//     每次都 upsert，保证从 1.0.x 备份升级时也能拿到新字段。
const ttoBlock = `
# tool-token-optimizer：被裁掉的中段可落盘取回。手机给 64 MB / 72 小时上限。
- id: tool-token-optimizer
  name: dsh-tool-token-optimizer
  config:
    inlineChars: 1200
    importantBudgetRatio: 0.4
    headRatio: 0.55
    tailRatio: 0.35
    toolBudgets: {}
    logSavings: false
    recovery: spill
    recoveryTtlHours: 72
    recoveryMaxMB: 64
`
patchText = upsertOverride(patchText, 'tool-token-optimizer', ttoBlock)
log(`同步 tool-token-optimizer 手机覆盖 → ${patchFile}`)
if (!dry) writeFileSync(patchFile, patchText)

// 6. 桌宠：手机上没有图形显示，桌面 helper 会被自动跳过；这里把配置调成手机尺寸 + 降频
const petConfig = join(DSH_HOME, 'dsh-pet', 'main-config.jsonc')
if (existsSync(petConfig)) {
  log(`调整桌宠配置 → ${petConfig}`)
  if (!dry) {
    const cfg = JSON.parse(readFileSync(petConfig, 'utf8'))
    for (const pet of cfg.pets || []) {
      pet.size = 200
      pet.display = 'web'
      pet.position = { corner: 'top-right', marginX: 8, marginY: 56 }
    }
    cfg.eventsRefreshSec = { whisper: 1800, balance: 900, sleepTalk: 3600 }
    writeFileSync(petConfig, JSON.stringify(cfg, null, 2) + '\n')
  }
} else {
  log('桌宠还没生成配置（首次启动后才有），跳过；重启后再跑一次即可')
}

// 7. wpac 技能装进技能根目录
log('安装 wpac 技能')
run(process.execPath, [join(vendorDir, 'dsh-wpac', 'scripts', 'install-skill.mjs')], root)

// 8. 自检：组合树、模块解析、client 入口、覆盖行、垃圾文件
if (!dry) {
  log('\n体检（verify.mjs）')
  try {
    process.stdout.write(run(process.execPath, [join(root, 'verify.mjs'), '--profile', profileName], root))
  } catch (error) {
    log('体检有失败项，见上面的 ✗ 行；修完再重启 App。')
  }
}

log('\n完成。重启 App 后生效；自检：dsh plugin doctor / 插件面板 或 plugin_doctor 工具。')
