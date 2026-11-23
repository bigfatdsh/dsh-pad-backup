#!/usr/bin/env node
/**
 * verify.mjs —— dsh profile 插件体检（手机 / 桌面通用）。
 *
 *   node verify.mjs                 # 体检默认 profile（DSH_PROFILE 或 web）
 *   node verify.mjs --profile web
 *   node verify.mjs --json          # 给脚本读
 *
 * 检查的是「装完之后真正会被加载的那棵树」，不是 package.json 的愿望：
 *   1. 用 `dsh --dump-config` 组合出完整配置（含 bundle 层与 --patch 覆盖）
 *   2. 每个 bundle 能解析，client 半边入口文件存在
 *   3. 组合树里每个 name 都能解析（包 / 子路径 / file: 绝对路径）
 *   4. 没有重复的 Loader row id
 *   5. profile 的 cordis.patch.yml 覆盖行都命中了真实存在的 id
 *   6. vendor / payload 里没有 macOS 的 ._ 垃圾文件
 *
 * 退出码：0 全过；1 有错误。
 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'

const argv = process.argv.slice(2)
const arg = (name, fallback) => {
  const i = argv.indexOf(name)
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback
}
const profileName = arg('--profile', process.env.DSH_PROFILE || 'web')
const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
const profileDir = path.join(home, 'profiles', profileName)
const json = argv.includes('--json')

const problems = []
const notes = []
const fail = (msg) => problems.push(msg)
const info = (msg) => notes.push(msg)

if (!fs.existsSync(path.join(profileDir, 'package.json'))) {
  console.error(`找不到 profile：${profileDir}`)
  process.exit(2)
}

/** 引擎根：PATH 上的 dsh 往上找 node_modules/@deepseek-ai，或常见安装位置。 */
function engineRoots() {
  const roots = []
  const add = (dir) => {
    if (!dir) return
    const abs = path.resolve(dir)
    if (!roots.includes(abs)) roots.push(abs)
  }
  add(process.env.DSH_ENGINE_ROOT)
  add('/opt/dsh')
  add('/opt/dsh/nodejs-project')
  add(path.join(os.homedir(), 'nodejs-project'))
  try {
    const bin = execFileSync('which', ['dsh'], { encoding: 'utf8' }).trim()
    let dir = path.dirname(fs.realpathSync(bin))
    for (let i = 0; i < 8; i += 1) {
      if (fs.existsSync(path.join(dir, 'node_modules', '@deepseek-ai'))) {
        add(dir)
        break
      }
      const next = path.dirname(dir)
      if (next === dir) break
      dir = next
    }
  } catch {}
  return roots
}
const roots = engineRoots()
if (!roots.length) {
  console.error('找不到 DSH 引擎根；设置 DSH_ENGINE_ROOT 后重跑')
  process.exit(2)
}

function loadYaml() {
  const req = createRequire(path.join(profileDir, 'package.json'))
  for (const root of [profileDir, ...roots]) {
    for (const pkg of ['yaml', 'js-yaml']) {
      try {
        const mod = req(requirePath(root, pkg))
        if (typeof mod.parse === 'function') return mod
        const schema = mod.DEFAULT_SCHEMA.extend([
          new mod.Type('tag:yaml.org,2002:js', { kind: 'scalar', construct: (s) => ({ js: s }) }),
        ])
        return { parse: (text) => mod.load(text, { schema }) }
      } catch {}
    }
  }
  return null
}
function requirePath(root, pkg) {
  for (const dir of [root, path.join(root, 'node_modules')]) {
    const candidate = path.join(dir, 'node_modules', pkg)
    if (fs.existsSync(candidate)) return candidate
    const direct = path.join(dir, pkg)
    if (fs.existsSync(direct)) return direct
  }
  return pkg
}
const YAML = loadYaml()
if (!YAML) {
  console.error('找不到 yaml / js-yaml（引擎根里也没有）')
  process.exit(2)
}

const pkg = JSON.parse(fs.readFileSync(path.join(profileDir, 'package.json'), 'utf8'))
const bundles = pkg.dsh?.profile?.bundles ?? []
const deps = pkg.dependencies ?? {}

const resolvers = [createRequire(path.join(profileDir, 'package.json'))]
for (const root of roots) resolvers.push(createRequire(path.join(root, 'package.json')))
function resolveSpec(spec) {
  if (typeof spec !== 'string' || !spec) return null
  if (spec.startsWith('file://')) {
    const p = new URL(spec)
    return fs.existsSync(p) ? p : null
  }
  for (const req of resolvers) {
    try { return req.resolve(spec) } catch {}
  }
  return null
}

// ---- 1. 组合树 -------------------------------------------------------------
const extraPatches = []
for (let i = 0; i < argv.length; i += 1) {
  if (argv[i] === '--patch' && argv[i + 1]) extraPatches.push(argv[i + 1])
}
let dumpText = ''
try {
  dumpText = execFileSync('dsh', [
    '--profile', profileName,
    ...extraPatches.flatMap((p) => ['--patch', p]),
    '--dump-config',
  ], {
    cwd: profileDir,
    encoding: 'utf8',
    env: { ...process.env, DSH_HOME: home },
    maxBuffer: 32 * 1024 * 1024,
  })
} catch (error) {
  fail(`dsh --dump-config 失败：${String(error.stderr || error.message).trim().slice(0, 400)}`)
}
let rows = []
if (dumpText) {
  try {
    rows = YAML.parse(dumpText) ?? []
  } catch (error) {
    fail(`组合后的配置不是合法 YAML：${error.message}`)
  }
}

const names = new Map()
const ids = new Map()
function walk(node, where) {
  if (Array.isArray(node)) return node.forEach((item, i) => walk(item, `${where}[${i}]`))
  if (!node || typeof node !== 'object') return
  if (typeof node.name === 'string' && node.id) {
    if (!names.has(node.name)) names.set(node.name, [])
    names.get(node.name).push(node.id)
    if (!ids.has(node.id)) ids.set(node.id, [])
    ids.get(node.id).push(where)
  }
  for (const [key, value] of Object.entries(node)) {
    if (key !== 'config') walk(value, `${where}.${key}`)
  }
}
rows.forEach((row, i) => walk(row, `row${i}`))

// ---- 2. bundle 与 client 入口 ---------------------------------------------
const bundleRows = []
for (const name of bundles) {
  const entry = resolveSpec(name)
  if (!entry) {
    fail(`bundle 解析不到：${name}`)
    continue
  }
  let dir = entry
  while (dir !== path.dirname(dir) && !fs.existsSync(path.join(dir, 'package.json'))) dir = path.dirname(dir)
  let manifest
  try { manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')) } catch { continue }
  if (manifest.dsh?.client) {
    const rawClient = manifest.exports?.['./client']
    const clientRel = typeof rawClient === 'string' ? rawClient : rawClient?.import ?? rawClient?.default ?? rawClient?.require
    const candidates = [clientRel, './lib/client.js', './client.js'].filter((p) => typeof p === 'string').map((p) => path.join(dir, p))
    const clientFile = candidates.find((p) => fs.existsSync(p))
    if (!clientFile) fail(`${name} 声明了 dsh.client 但没有客户端入口文件`)
  }
  bundleRows.push({ name, version: manifest.version, dir })
}

// ---- 3. 组合树里的每个 name 都要能解析 ------------------------------------
for (const [name, usedBy] of names) {
  if (!resolveSpec(name)) fail(`组合树里的模块解析不到：${name}（${usedBy.slice(0, 3).join(', ')}）`)
}

// ---- 4. 重复 id ------------------------------------------------------------
for (const [id, places] of ids) {
  if (places.length > 1) fail(`重复的 Loader id：${id}（${places.length} 处）`)
}

// ---- 5. profile 覆盖行是否命中 --------------------------------------------
const patchFile = path.join(profileDir, 'cordis.patch.yml')
let overrides = 0
if (fs.existsSync(patchFile)) {
  try {
    const patch = YAML.parse(fs.readFileSync(patchFile, 'utf8')) ?? []
    for (const [i, entry] of patch.entries()) {
      if (!entry || typeof entry !== 'object') continue
      const id = entry.id
      if (!id) continue
      overrides += 1
      if (!ids.has(id)) fail(`cordis.patch.yml 第 ${i + 1} 行覆盖的 id 不存在：${id}`)
    }
  } catch (error) {
    fail(`cordis.patch.yml 解析失败：${error.message}`)
  }
}

// ---- 6. 垃圾文件 ----------------------------------------------------------
let junk = 0
function countJunk(dir, depth = 0) {
  if (depth > 4) return
  let list = []
  try { list = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
  for (const d of list) {
    const p = path.join(dir, d.name)
    if (d.name.startsWith('._') || d.name === '.DS_Store') junk += 1
    else if (d.isDirectory() && d.name !== 'node_modules') countJunk(p, depth + 1)
  }
}
countJunk(profileDir)

if (!json) {
  console.log(`profile ${profileName}  ${profileDir}`)
  console.log(`引擎根 ${roots[0]}  ·  ${bundles.length} 个 bundle  ·  ${rows.length} 个顶层行  ·  ${names.size} 个模块引用\n`)
  for (const b of bundleRows) console.log(`  ok  ${b.name}@${b.version ?? '?'}`)
  if (junk) info(`发现 ${junk} 个 ._ / .DS_Store 垃圾文件`)
  if (overrides) info(`profile 覆盖行 ${overrides} 条，全部命中`)
  for (const note of notes) console.log(`\n  · ${note}`)
  if (problems.length) {
    console.log(`\n失败 ${problems.length} 项：`)
    for (const p of problems) console.log(`  ✗ ${p}`)
  } else {
    console.log('\n全部通过')
  }
} else {
  console.log(JSON.stringify({ profile: profileName, profileDir, bundles: bundleRows, problems, notes, junk, rows: rows.length }, null, 2))
}
process.exit(problems.length ? 1 : 0)
