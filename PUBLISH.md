# 构建、离线使用和发布

## 使用者

手机和电脑都从 [dayucampus.github.io](https://dayucampus.github.io/) 进入标准版。等候签收单、人物或校园超过 8 秒时，可选择继续等待或使用轻量版。阅读录取通知书的时间不计入等候时间。轻量版按段加载，浏览器允许缓存时，刷新后可以复用核验过的分段。

选择轻量版后，原页面继续加载标准版。出现「标准版已就绪」时，点「启用标准版」即可在原来的位置继续漫游，使用下文的版本菜单和离线下载。选择「稍后」可以先收起通知。

直接[打开校园](https://dayucampus.github.io/dayu-campus/)。容易晕 3D 的同学可以从[定点看景](https://dayucampus.github.io/dayu-campus/?still=1#old/view/archway)或[静态影像](https://dayucampus.github.io/dayu-campus/guide.html#look)开始。

### 更新网页入口

在 `source` 下更新拍立得所用的视点后，先运行 `node release/previews.cjs`。再按下文执行 `npm run build` 和 `npm run release:stage`，一起部署以下文件。

- `docs/index.html` 先显示签收单，等待时按需读取 `docs/mobile/album/` 的相册预览。网页按优先级读取 `docs/mobile/standard-*.bin`，进度只统计已校验的分段。主站传输缓慢时可从同一仓库的公开原始文件补齐。两种来源和本机缓存均核对文件长度与 SHA-256，完整内容再走原有签名校验。选择轻量版后，人物和校园优先下载，标准版保留已收好的部分，进校后恢复并行下载。
- `docs/dayu-campus.html` 是可下载的自包含文件，也是离线缓存的完整内容。用这个文件核对发行包的 `dayu-campus.html` 和 `docs/SHA256SUMS.txt`。`docs/sw.js` 会再核对完整文件的 SHA-256，浏览器已存好时无需再次下载。
- `docs/fonts/dayu-fang-2d55eb51.woff2` 是作文纸按需加载的补充字库。字库更名时同步核对 `source/community/grid-fang.css`、`source/release/legacy.cjs`、漫游和共建簿的字体加载策略及测试样例。离线页使用内嵌字库和设备字体。
- `docs/play.html` 与 `docs/mobile/` 的人物、校园、校徽和视点资源同时更新。分段文件名与校验值来自同一次构建。分支冲突时先合并源码，再重新生成整套文件，避免拼接不同版本的分段。
- 运行 `npm run test:mobile` 验证八秒选择、断线补传、签收单交接、跳跃与原地切换。用 `npm run test:legacy` 检查旧网址。发布后用 `node release/mobile-test.cjs --live` 和 `node release/smoke.cjs --live` 验证轻量版、标准版及离线重开。

### 离线使用

首次签收后进入校园，右上角显示版本号。选择“保存自动更新版”，即可把当前漫游、楼距图和校园角色卡带走。单文件可在断网时打开，首次查看完整的影像册需要联网，也可下载对照册。浏览器清除网站数据或处于无痕模式时，本地存档与离线缓存可能不会保留。

主页和自动更新文件在打开、恢复联网或长时间停留时检查版本。完整网页需要通过项目签名和散列校验后才能作为新版启用。下载时不会打断当前漫游，重新打开时切换。版本菜单里可以提前切换、回到已保留的上一版或恢复自动切换。旧版只有在本机已有存档时才可回退。浏览器不支持更新所需的接口时仍可使用文件内置版。

独立的 `scene.html` 只包含漫游。校牌使用浏览器的本地存储，与更新包分开。每台设备和浏览器各有自己的存档。角色可以自行导出，房间标注请保留 JSON 备份。更新服务只读取站点的版本清单和对应页面。

主页和独立漫游开场使用同一张签收桌。访问 `?mail=1` 可重看录取通知书。浏览器保存老校牌时会带入信息，补签并保存后再进入可直接继续。在设置里修改或重签，无需清空本机存档。

## 复原项目

在项目的 `source` 目录用 Node.js 运行以下命令。建议使用 Node.js 24 和本机 Chrome，或通过环境变量 `BROWSER_CHANNEL=msedge` 选择 Edge，硬件或软件渲染需能创建 WebGL 2 上下文。

```sh
npm ci
npm run build:all
npm test
npm run test:atlas
npm run test:rooms
npm run test:guide
npm run test:players
npm run test:perspective
npm run test:admission
npm run test:profile
npm run test:mailbox
npm run test:wall
npm run test:football
npm run test:lab
npm run test:dining
npm run test:fireworks
npm run test:washroom
npm run test:community
npm run test:tour
npm run test:ui
npm run test:release
npm run test:pages
```

完整构建先生成房间表、角色卡、楼距图，再离屏渲染两个校区的视点，刷新 `thumbs.js` 并打包离线漫游与影像对照。浏览器字体和图形驱动会影响渲染结果。若只想改动并查看漫游，`npm run build` 可以复用仓库内的模型缩略图。用 `npm run export` 可生成标准 GLB，`npm run validate` 检查导出文件。

`npm run test:release` 在临时目录验证下载、回退和异常处理。`npm run test:pages` 使用本地静态目录演练正式页面间的切换，包含两种浏览方式、楼距、校庆、角色卡、更新和离线打开。

## 共建簿与校友留言

特别来信保存在 `source/community/special.json`。共建簿与校门信箱按王怀信、ChatGPT 的顺序展示两封信，文末互相链接。保留 `author` 和 `chatgpt` 两个键，确保 `join.html#letter-author` 和 `join.html#letter-chatgpt` 的分享地址长期有效。改稿时依次运行 `npm run build`、`npm run community`、`npm run test:mailbox` 和 `npm run test:community`，再按漫游发布流程更新网页。寄语的三栏作文纸共 1125 格，超过 1000 字以淡红色提示。题目、段落和空白按实际占格计算。地点提议仍限 400 字。草稿和倒计时保存在本机。共建页和漫游共用排版及校验逻辑，自动更新入口通过场景专用的消息通道读写本机草稿，测试时同时验证常规页和隔离页。

`npm run community` 将共建页和缩略图写到 `docs`。留言板保留同站 `docs/community.json` 中的历史记录，更新页面不会清空已收录的记录。共建页与漫游均由浏览器直接把密封信交给[校友信箱](https://dayu-campus-mail.jelsonwang.chatgpt.site)。提交和查看公开页面都不需要账号。只有在确认写入并读回对应记录后才显示回执。收件服务与数据表见 [server](source/community/server/README.md)。

三个门口的信箱与 `join.html#board` 合并读取 `community.json` 和信箱的 `/api/board`。前者保留以往收录的内容和地点，后者只展示已公开的云端寄语。新寄语不记录校区、房间和地点。校牌和照片不会参与。密封附件可投到 [jelson@qq.com](mailto:jelson@qq.com)，审核时用文件路径代替议题号。

### 云端寄语和本机审稿桌

从 v3.2.8 开始，浏览器先以 [guard.cjs](source/community/guard.cjs) 检查新寄语。投稿人可直接点击按钮同意公开，无需额外勾选。只有选择「投信」且整段符合规则时，才随密封原件提交一份拟公开字段，服务器重新校验后原子写入。其余稿件只传原密封包。疑似广告、陌生署名、个人信息、重复投递或短期集中投稿不会直接公开。云端不持有解密、站点签名或 GitHub 凭据。主站自动审核无需运行个人电脑。主站未返回有效回执时，浏览器自动转寄一次。自动转寄和直接选择「备用投递」都只将原密封件发给 Formspree，由维护者从收件邮箱查收并人工审核。主站可能已收到信但回执丢失，收录前应以密封件编号和正文对照云端、仓库的公开记录，避免重复。备用站接收与主站回执分开记录。

在维护者设备的 `source` 下运行 `npm run mail:review`。本机页面仅监听回环地址。默认查看「待复核」，在网页里对照回执和原文确认公开、暂不公开或撤下。已发布和已撤下的稿件不再列入命令行待审列表。新稿在服务里直接生效，不需要再把同一封信写进静态清单。旧静态条目仍按下文的 `hide` 方式修改。地点补充需另行核实，保留原收录流程。

「请 Dot 辅审」只生成可编辑节选。先删除正文里的姓名、私人线索及任何联系信息，确认后才复制，由维护者自行交给 Dot。程序不代发，Dot 没有发布权限。

独立的管理凭据用 `node community/reader.cjs check --editor` 检查。备份或恢复时在下方只读凭据的命令末尾加 `--editor`，另用独立的文件和口令。更换维护者时须妥善移交三份信箱凭据。新部署可使用 `create --editor` 初始化，不可覆盖原有凭据。

运行 `npm run test:moderation` 检查规则、投递与公开。维护者加测 `node community/test-moderation.cjs --owner` 可在回环服务和内存数据库验证签名、撤下与界面操作。测试采用模拟稿件，不查询真实收件箱，不向线上投稿。

只有持收件密钥的维护者能解读密封包。收件密钥与版本签名密钥分开，公开仓库仅保存公钥。Windows 本地保管使用 DPAPI，换机前用 `node community/key.cjs backup 仓库外的完整文件路径` 导出加密备份并分开保管口令，换机后用 `node community/key.cjs restore 仓库外的完整文件路径`。口令由 `DAYU_MAIL_PASSPHRASE` 提供，至少 16 个字符，勿写入仓库、脚本或命令历史。

免登录收件另需一把独立的只读签名钥匙。命令与收件密钥相同，把 `key.cjs` 换成 `reader.cjs`，分别使用独立的文件名和备份口令。换机前应同时备份。请勿发布私钥、备份、原文或待审文件。

在 `source` 目录按需审核。收件箱会按信件编号去重，列出免登录投递与旧版 GitHub 议题中的待审核来信。旧议题需已登录的 GitHub CLI。某个来源不可用时工具明确提示，其他来源仍能单独读取。依照 [投稿和收录规则](CONTRIBUTING.md) 核对每封来信，按实际回执号、旧议题号（例如 `"#123"`）或本地密封文件路径代替下方示例。

```sh
node community/key.cjs check
node community/reader.cjs check
node community/review.cjs inbox
node community/review.cjs show DY-0123456789ABCDEF
node community/review.cjs accept DY-0123456789ABCDEF 校验值
node community/review.cjs check
node community/test.cjs --owner
```

只对同意公开且已通过审核的内容执行 `accept`，所用校验值来自刚才的 `show`。条目有改动需重新审核。收录写入本地公开清单，先检查差异再发布。撤下条目用 `node community/review.cjs hide 记录ID`，同样需发布清单。历史提交和公开议题仍可能保留痕迹。无需为一篇留言重发整套软件。上线后可运行 `node community/test.cjs --owner --live`，投信请求由测试程序在本机模拟，不产生真实投递。

## 合影和漫游短片

生成漫游后，在 `source` 下运行 `node share.cjs`，可生成一张示例校牌合影和三个手机入口的二维码。示例人物由代码绘制。

`node film.cjs check` 会输出每个镜头的首尾预览。运行 `node film.cjs` 得到 1920 × 1080、每秒 24 帧的图像序列和包含各段时长与位置的 `filmframes-3/frames.json`。输入不变时，中断后再次运行可接着渲染。更改场景或字幕后要先把旧目录另存。可以用 FFmpeg 合成无声影片。

```sh
ffmpeg -framerate 24 -i filmframes-3/%05d.jpg -an -vf "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -crf 18 -preset medium -g 48 -movflags +faststart -colorspace bt709 -color_trc bt709 -color_primaries bt709 dayu-walk.mp4
```

### 手机短片与静态选景

`docs/watch.html` 可以直接打开，所有画面来自本项目三维渲染。片段由 `docs/film/shots.js` 按起始帧定位。首次浏览只显示静态画面，点击播放后加载 `docs/film/dayu-mobile.mp4`。切换地点会暂停影片，选景链接可带地点编号，如 `watch.html#B202`。

更新短片时，在 `source` 内生成视点和逐帧序列后，运行 `node watch-assets.cjs` 刷新目录与静帧。用下面的命令把上面的 1080p 成片转为手机版，先核对画面、帧率和片长，再将文件放入 `docs/film/`。更新下载链接时同步核对版本。

```sh
ffmpeg -i dayu-walk.mp4 -an -vf "scale=1280:720:flags=lanczos,format=yuv420p" -c:v libx264 -crf 23 -preset medium -g 48 -movflags +faststart -colorspace bt709 -color_trc bt709 -color_primaries bt709 dayu-mobile.mp4
```

在 `source` 内运行 `node watch-test.cjs` 检查五种窗口尺寸、全部地点和分段播放。发布后可再加 `--live` 检查线上站点。浏览器需能解码 H.264。

## 离线合集和独立模型

从包含 `docs` 的完整仓库开始。运行 `npm run build:all`、`npm run export` 和 `npm run validate`，再执行 `npm run bundle` 和 `npm run test:bundle`。离线包会使用当前版本的已发布网页，并核对主程序、影像册、楼距图和角色卡的摘要。封面插图来自 `source/captures`，模型取自 `source/models`。结果放在 `outputs/distribution`。

- `dayu-campus.html` 是可带走的自动更新文件。
- `dayu-offline.zip` 包括离线入口、独立漫游、影像对照、房间标注、楼距图和角色卡。全部解压后打开“从这里开始.html”。
- `dayu-models.zip` 包含两份 GLB、导入预览和许可。GLB 不含漫游控制和校庆动态布置。
- `npm run rooms` 另在 `outputs` 生成两种房间标注包和发群文字。执行 `node rooms/cohort.cjs` 会生成 2019 级的独立回忆包。打包前检查示意图与编号，保持个人回忆文件和公开素材分开。

校友只想复用已公开的版本时，可以直接从 [Releases](https://github.com/DayuCampus/dayu-campus/releases) 下载，无需安装开发工具。

## 维护发布

1. 发布渠道由 `source/release/channel.json` 中的账号、仓库名、分支和公钥确定。私钥只在维护者设备上，用 `npm run release:check` 核对。代码和独立网页的构建都不依赖私钥。
2. 更新 `source/package.json`、锁文件的版本号和 `source/release/notes.json` 的简短说明。完整构建并通过测试后，在 `source` 下运行 `npm run release:stage`。程序读取 `outputs` 的四份 HTML，写入 `docs` 并生成签名清单、主页和离线缓存脚本。对同一份内容重复运行会沿用现有修订号。
3. 更新房间数据时，运行 `npm run rooms:stage`，将标注成品分别更新到 `docs/rooms.html` 和 `docs/new-rooms.html`，同步对应的印刷图、PDF 与表格。它们可独立访问，另行维护。
4. 运行 `npm run test:pages`。先检查差异，确认没有个人资料、相册、原始影像、访问凭据和临时文件。将对应的源码、许可和静态文件一次提交到发布分支。Pages 使用 `main` 的 `/docs`。发布后运行 `node release/smoke.cjs --live`，用临时浏览器打开正式网址，核对版本与离线重开。
5. 完整 GLB、视频和离线合集通过 GitHub Releases 分发。对每个下载文件计算 SHA-256，核对平台回报的摘要，随发布附件和 `docs/SHA256SUMS.txt` 各保留一份清单。网页另保留一份 720p 影片供点播。与本版本相同的源码和渲染资源遵守项目许可。第三方标识和校友保存在本机的资料不在开放许可内。

## 迁移组织和保留旧网址

对外优先分享 [dayucampus.github.io](https://dayucampus.github.io/)。短网址由 [DayuCampus/DayuCampus.github.io](https://github.com/DayuCampus/DayuCampus.github.io) 的 main 根目录维护。发布后分别打开根路径、`dyhs/`、`dyzx/` 和带参数、锚点的旧链接，确认都能进入本次主线构建。只有网址变化时才需要调整短网址仓库。

项目已从个人名下转入 [DayuCampus/dayu-campus](https://github.com/DayuCampus/dayu-campus)。仓库编号仍为 [1513808898](https://api.github.com/repositories/1513808898)。常规发布沿用这一配置。维护者先查[新旧仓库分工](README.md#workflow-move)，再按以下顺序发布。

1. 核对 GitHub 主线、本地基线和版本号。主站用 `DayuCampus/dayu-campus` 的 `main /docs`。原网址来自 [JelsonWang/JelsonWang.github.io](https://github.com/JelsonWang/JelsonWang.github.io)，发布来源是 `main /docs`，校园位于 `docs/dayu-campus/`。不要在个人名下重建原项目同名仓库。其他个人站点内容保留原状。
2. `source/release/channel.json` 的 `siteOwner` 决定现行网址。签名频道的 `owner`、`repo`、`branch` 和验证公钥沿用原值。新旧客户端都能验证同一频道。署名、收件服务和收件密钥各自独立。用模拟信核对投递，未经授权不要发送真实来信。
3. 从 `source` 重新生成需要更新的页面。扫码海报用 `node share.cjs` 生成，把 `outputs/手机扫码进校园.png` 复制到 `docs/print/play.png`。房间图用 `npm run rooms` 和 `npm run rooms:stage` 生成。旧印刷品上的二维码仍需实测。
4. 正常构建、测试并按上方发布流程签发新版本。四个受签名保护的网页在签名前加入旧域名判断。复制到旧站时必须逐字节相同。新域名、本机打开和内嵌离线页面继续正常运行。严禁在签名后自行改写网页。
5. 新站已部署后运行 `node source/release/legacy.cjs --redirect ../campus-after-move`。从主仓库根目录运行，选择仓库外尚不存在的输出目录。命令会检查项目归属、构建提交、网页摘要及签名，只生成本机文件。生成的 `personal/` 用于旧网址兼容。把 `organization/profile/README.md` 与 `organization/AGENTS.md` 对应同步到 [DayuCampus/.github](https://github.com/DayuCampus/.github)。两份说明均引用项目的同一份协作协议。已有简介或说明时人工合并，保留其他项目的内容。
6. 启用旧站前后都要检查首页、`scene.html?play=3`、`join.html#board`、`watch.html#B202`、`rooms.html?year=2019#B`、`cooperate.html` 和二维码。带查询参数和锚点的地址应停在新站的同一页面。旧版离线缓存退出后，下次访问进入新站。已有标签页的操作和本机资料会保留，跨域后可能需要重新签收。
7. 后续发布涉及网页、更新清单、公开寄语、协作协议或旧版下载资源时，重新生成兼容目录，比较差异，只同步本次涉及的文件。签名清单与对应页面一并发布。若新站不可用，优先恢复此前通过校验的旧站目录，保留所有 Git 历史和已有附件。

`--standby` 只服务于尚未迁移的历史版本。现行频道用 `--redirect`。旧站更新后，从 GitHub Pages 的部署记录核对兼容站的提交号，再请求旧网址。若地址多出一层 `docs/`，核对发布来源和最新成功构建，避免把仓库根目录当作站点目录。

安装依赖后，可在根目录运行 `node source/release/test-legacy.cjs`。测试用临时密钥和本机模拟站点验证新旧地址、浏览器返回、历史更新文件、缓存退出和两份指南。它不使用项目私钥，不执行真实迁移。正式迁移后还需从真实旧网址逐项验证。

## 独立分支

只发布静态漫游时，把 `outputs` 中的单文件漫游复制为自己站点的 `index.html` 即可。若需要一个独立的自动更新渠道，在自己的副本中先另存原来的 `source/release/channel.json` 与 `docs/channel.json`，移出这两个旧的渠道文件，再从 `source` 运行 `node release/key.cjs create 账号 仓库名`。自有渠道应使用自己的公钥、仓库和站点链接。随项目提供的公开配置不能给原站点签发更新。

Windows 默认在当前用户配置目录下用 DPAPI 保存私钥。其他环境可通过 `DAYU_SIGNING_KEY` 指定项目外的 PKCS#8 DER 文件路径，新建时它必须尚不存在。备份使用 `node release/key.cjs backup 项目外备份路径`，恢复使用 `node release/key.cjs restore 项目外备份路径`。两步均从环境变量 `DAYU_BACKUP_PASSPHRASE` 读取口令，最低 16 位。妥善保管备份与口令，避免写入仓库或发布包。
