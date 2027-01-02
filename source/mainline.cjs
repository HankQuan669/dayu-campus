'use strict'
// GitHub 是工作副本之间的交接处。查主线不改文件，只有显式选择同步才会快进。
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')
const ROOT = path.resolve(__dirname, '..')
const OWNER = require('./release/channel.json').siteOwner || 'JelsonWang'
const repo = OWNER + '/dayu-campus'
function official(url) {
  const m = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w-]+)\/dayu-campus(?:\.git)?\/?$/i.exec(url)
  return !!m && [OWNER, 'JelsonWang'].some(n => n.toLowerCase() === m[1].toLowerCase())
}
function command(cwd, file, args) {
  return execFileSync(file, args, {
    cwd, encoding: 'utf8', windowsHide: true, timeout: 90000, maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    stdio: ['ignore', 'pipe', 'pipe']
  }).trimEnd()
}
function githubLogin(prompt) {
  const gh = (...args) => command(ROOT, 'gh', args)
  try {
    if (prompt) {
      try { gh('auth', 'status', '--hostname', 'github.com', '--active') }
      catch (err) {
        if (err.code === 'ENOENT') throw err
        execFileSync('gh', ['auth','login','--hostname','github.com','--web','--git-protocol','https'],
          { cwd: ROOT, stdio: 'inherit' })
      }
    }
    return gh('api', '--hostname', 'github.com', 'user', '--jq', '.login')
  } catch {
    throw Error('未能核实 GitHub 账号。请检查联网和 GitHub CLI 登录。只查主线可以不登录。')
  }
}
function workspace(root = ROOT, { allowed = official, account = githubLogin, log = console.log } = {}) {
  const git = (...args) => command(root, 'git', args)
  const at = (dir, ...args) => git('-C', dir, ...args)
  const cleanText = str => str.replace(/[\x00-\x09\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, '')
  const tip = ref => cleanText(git('log', '-1', '--format=%h %s', ref))
  const current = dir => at(dir, 'branch', '--show-current')
  const local = name => 'refs/heads/' + name
  const has = name => !!git('branch', '--list', '--format=%(refname)', name)
  function compare(head, base, name) {
    git('merge-base', head, base)
    const [ahead, behind] = git('rev-list', '--left-right', '--count', head + '...' + base)
      .split(/\s+/).map(Number)
    const state = behind ? (ahead ? '双方都有新提交' : '远端有更新')
      : (ahead ? '已包含远端提交' : '已同步')
    log(name + ' · ' + state + ' · 领先 ' + ahead + '，落后 ' + behind)
    if (behind) log(cleanText(git('log', '-5', '--oneline', head + '..' + base)))
    return { ahead, behind }
  }
  function busy(dir) {
    if (at(dir,'status','--porcelain=v1','--untracked-files=normal')) return true
    const gitDir = at(dir, 'rev-parse', '--absolute-git-dir')
    return ['MERGE_HEAD','REBASE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-merge',
      'rebase-apply','sequencer','BISECT_START','index.lock'].some(p => fs.existsSync(path.join(gitDir,p)))
  }
  function advance(dir, name, target) {
    const { ahead, behind } = compare(local(name), target, name)
    if (busy(dir) || ahead && behind || current(dir) !== name) {
      log('有本地修改、未完成的操作或分叉。已保留当前文件，没有合并。')
      return false
    }
    if (behind) {
      at(dir, '-c', 'submodule.recurse=false', 'merge', '--ff-only', '--no-autostash', '--no-overwrite-ignore', target)
      log('已快进 ' + name + ' 到 ' + tip(target))
    }
    return true
  }
  function run(args = []) {
    const [mode = '--check', topic] = args
    if (mode === '--help') {
      log('无参数只检查。--sync 安全快进，--login 登录后同步，--new 任务名 新建，--resume 任务名 接续，--share 推送自己已提交的任务。')
      return
    }
    const task = ['--new','--resume'].includes(mode)
    if (task ? args.length !== 2 : args.length > 1 || !['--check','--sync','--login','--share'].includes(mode)) {
      throw Error('参数不符。请运行 node source/mainline.cjs --help。')
    }
    const slug = /^[a-z0-9][a-z0-9_-]{0,47}$/i
    if (task && !(mode === '--resume' && topic === '@me') && !slug.test(topic)) {
      throw Error('任务名以字母或数字开头，只用英文字母、数字、短横线和下划线，最多 48 个字符。')
    }
    const user = (task || mode === '--share' || mode === '--login') ? account(mode === '--login') : ''
    if (user && !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(user)) throw Error('GitHub 用户名格式异常。')
    if (user) log('当前 GitHub 账号 · ' + user)
    const remotes = git('remote').split(/\r?\n/)
    const remote = ['upstream', 'origin'].find(r => remotes.includes(r) && allowed(git('remote','get-url',r)))
    if (!remote) throw Error('主线未核实。未找到指向 ' + repo + ' 的 upstream 或 origin。')
    const tracking = name => 'refs/remotes/' + remote + '/' + name
    function fetch(name) {
      // 查主线时只抓取引用，避免本地大素材的自动打包占满联网超时。常规 Git 操作仍按用户配置维护。
      git('fetch','--no-auto-gc','--no-tags','--no-recurse-submodules',remote,local(name) + ':' + tracking(name))
      return git('rev-parse','--verify',tracking(name) + '^{commit}')
    }
    function exists(name) {
      return !!git('ls-remote','--refs',remote,local(name))
    }
    let head
    try { head = fetch('main') }
    catch { throw Error('主线未核实。请检查 GitHub 网络和远端地址，本地文件未改动。') }
    if (git('rev-parse','--is-shallow-repository') === 'true') throw Error('浅克隆缺少历史，请先补齐历史再比较。')
    const branch = current(root)
    const dirty = busy(root)
    log('GitHub ' + remote + '/main · ' + tip(head))
    log(dirty ? '工作区有本地改动或 Git 操作，请保留。' : '工作区干净。')
    const sync = mode === '--sync' || mode === '--login'
    if (sync || task) {
      log('开工先看 · 在最新主线 README 查关联模块、旧存档和验证方法。影响后续协作时请同步更新该节。')
      log('https://github.com/' + repo + '/blob/' + head + '/README.md#agent-changes')
    }
    const prefix = 'work/' + user + '/'
    if (sync && branch === 'main') {
      const ready = advance(root, 'main', head)
      return { ready, head, dir: root }
    }
    compare('HEAD', head, '当前 ' + (branch || 'HEAD（分离）') + ' 对主线')
    if (branch !== 'main' && has('main')) compare(local('main'), head, '本地 main 对主线')
    if (mode === '--check') return { head, dir: root }
    if (sync) {
      const own = user && (branch === user || branch.startsWith(prefix) && slug.test(branch.slice(prefix.length)))
      if (own && exists(branch)) {
        const ready = advance(root, branch, fetch(branch))
        return { ready, head, dir: root }
      }
      log('当前目录保留原样。已抓取最新主线，任务分支不会被主线替换。')
      return { head, dir: root }
    }
    if (remote !== 'origin') throw Error('Fork 请按 README 的 upstream 流程同步，个人工作区命令用于主仓库直连副本。')
    if (mode === '--share') {
      if (!user || branch === 'main' || !(branch === user || branch.startsWith(prefix) && slug.test(branch.slice(prefix.length)))) {
        throw Error('只能推送当前账号自己的任务分支。')
      }
      if (dirty) throw Error('请先检查并提交选定的修改。不会自动暂存或上传工作文件。')
      const pushUrls = git('remote','get-url','--push','--all',remote).split(/\r?\n/)
      if (pushUrls.length !== 1 || !allowed(pushUrls[0])) throw Error('推送地址不是唯一的主仓库地址。')
      if (exists(branch)) {
        const { behind } = compare('HEAD',fetch(branch),'与同一任务的云端版本比较')
        if (behind) throw Error('另一端已有新提交，请先接续并核对差异。未推送。')
      }
      git('-c','push.followTags=false','push','--no-force','--no-follow-tags','-u',remote,local(branch) + ':' + local(branch))
      log('已推送个人任务 ' + branch + '。主线保持不变。')
      return { head, dir: root, branch }
    }
    const name = topic === '@me' ? user : prefix + topic
    if (!user || name === 'main') throw Error('不能把 main 当作任务分支。')
    const here = has(name), there = exists(name)
    if (mode === '--new' && (here || there)) throw Error('已有同名任务，请使用 --resume 接续或另取任务名。')
    if (mode === '--resume' && !(here || there)) throw Error('没有这个任务。请确认之前在另一台设备已提交并推送。')
    const base = there ? fetch(name) : head
    if (there) git('merge-base', head, base)
    const checkout = git('worktree','list','--porcelain','-z').split('\0\0')
      .map(row => row.split('\0')).find(row => row.includes('branch ' + local(name)))
    const primary = git('rev-parse','--path-format=absolute','--git-common-dir')
    const dir = checkout ? checkout[0].slice('worktree '.length)
      : path.join(path.dirname(path.dirname(primary)), 'dayu-tasks', user, topic === '@me' ? 'personal' : 'task-' + topic)
    if (!checkout) {
      if (fs.existsSync(dir)) throw Error('任务目录已经存在，不会覆盖。请检查 ' + dir)
      if (here) git('worktree','add',dir,name)
      else git('worktree','add','--no-track','-b',name,dir,base)
    }
    if (current(dir) !== name || fs.realpathSync(at(dir,'rev-parse','--path-format=absolute','--git-common-dir')) !== fs.realpathSync(primary)) {
      throw Error('工作树归属发生变化，已停止同步。')
    }
    log('任务 ' + name + '\n工作目录 ' + dir)
    const ready = there ? advance(dir, name, base) : !busy(dir)
    compare(local(name),head,'任务对主线')
    return { ready, dir, head, branch: name }
  }
  return run
}

if (require.main === module) {
  try {
    const result = workspace()(process.argv.slice(2))
    if (result?.ready === false) process.exitCode = 2
  } catch (error) {
    const reason = error.status !== undefined || error.code
      ? 'Git 操作失败，请核对仓库、网络、分支历史及目录权限。没有执行强推。' : error.message
    console.error(reason)
    process.exitCode = 1
  }
}
module.exports = { workspace, official }
