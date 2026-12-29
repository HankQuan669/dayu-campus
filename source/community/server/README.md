# 校友信箱服务

[校友共建页](https://dayucampus.github.io/dayu-campus/join.html#board)和漫游信箱调用同一服务。收件、复核与公开展示由 Worker 和 D1 完成，维护者关机也可接收新投稿。浏览器端见 [deliver.js](../deliver.js) 和 [board.js](../board.js)，维护者使用[本机审稿桌](../moderate.cjs)。

## 寄语如何公开

1. 访客确认公开范围后，浏览器在本地密封原件。地点补充、旧版投递、代投、需要复核的寄语只通过 `POST /api/deliver` 提交密封包。格式为 `text/plain`，使用 `dayu.mail.1`。
2. 只有新寄语经[规则检查](../guard.cjs)符合自动公开条件时，浏览器才通过 `POST /api/submit` 额外递交拟公开的题目、正文、落款日期、昵称、其他信息。请求用 `text/plain` 发送 `dayu.auto.1` 数据和明确的公开同意。联系方式只留在密封原件中。服务端再次校验字段和内容，拒绝格式异常的请求，无法判定的内容只保留密封包。
3. 规则按全文判断。明确的校园祝福和回忆可自动公开，陌生用语、可识别的个人信息、疑似广告、攻击性内容等留给维护者处理。寄语的三栏共 1125 格，第 1001 字开始提示。地点提议限 400 字。自动公开全站每分钟最多 5 封、每小时最多 40 封。与既有云端公开稿正文重复或超出公开限额的来信转交复核。全站收件上限为每分钟 40 封、每小时 600 封。
4. 回执号由 `DY-` 加密封包 SHA-256 的前 16 位十六进制字符组成。同一密封包重试会得到原回执，不会再次公开已撤下的内容。回执不授予读信或管理权限。
5. `GET /api/board` 只返回已公开的寄语，按最近公开时间排序，每页最多 100 封。客户端按 `more` 及 `?offset=100` 等参数读取最近 5000 封，与原有静态清单合并。不会展示密文、联系方式或未公开的内容。
6. `GET /api/inbox` 按回执或序号读取，使用独立的限时读取签名。`POST /api/moderate` 使用另一把管理签名钥匙，对指定密封包和当前修订号确认公开、暂不公开、恢复待审或撤下。状态变化后再次提交旧指令会失败。审核、备份与发布见 [PUBLISH.md](../../../PUBLISH.md)。

## 独立部署和验证

给 Worker 绑定 D1 数据库 `DB`，新建库先执行 [schema.sql](schema.sql)，再执行 [0001_publication.sql](0001_publication.sql)。已有旧表只需执行第二份迁移一次，旧信默认保持密封。将以上路径和 `GET /api/health` 交给 `inbox(request, env.DB)`。健康检查会核对新表字段并返回 `ready` 和 `auto`。

独立站点使用自己的收件、读取和管理钥匙。核对 [public-keys.json](public-keys.json) 中的 `reader`、`kid` 与客户端的 `reader.json`、`mailbox.json`，并配套更新 [editor.json](../editor.json)。服务只需公钥配置。更换服务时还需同步 `community/service.json` 和两份网页模板中的 `connect-src`，重新构建并发布。不要把私钥写入站点、仓库或网页。

在 `source` 下运行 `node community/test-moderation.cjs --owner`，用虚构来信和临时数据库验证规则、投递、公开、撤下和本机审稿桌。上线后只核对公开页、接口结构与权限。网页自动测试会模拟投递，不向正式信箱写入测试信。
