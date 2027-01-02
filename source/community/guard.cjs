'use strict'
// 浏览器先筛选，收件端用同一份规则独立复核。只有整段都能识别的校园短笺可以自动公开。
const {readContent,photoTitle}=require('./mail.cjs')
const fields=['body','title','alias','year','writtenOn','shot']
const consent='投递即同意审核后公开题目、正文、落款、昵称和其他信息，含公开仓库。主站可自动审核。未收到回执时，自动由 Formspree 转寄密文，交人工审核。联系方式不公开。'
const flat=s=>s.normalize('NFKC').toLowerCase().replace(/[\p{Z}\p{P}\p{S}\p{C}\s]/gu,'')
const privateInfo=/联系方式|手机号|电话|学号|微信|微[信芯]|[薇威][信芯]|[加留][微薇v]|扣扣|qq|q群|进群|群号|私[聊信]|邮箱|住址|身份证|地址|电话|联系我|门牌|[0-9]{5}|[零〇一二三四五六七八九幺两]{5}|[a-z]{5,}|https?|www|二维码|扫码|密钥|密码|抖音号|公众号|网盘|点击|链接/u
const ad=/返现|扫码(?:进|领|加)|私[聊信]领|领[券钱]|[优折]惠券|刷单|兼职|日结|代[考写购办]|招生代理|低价|带货|贷款|投资理财|加群|推广|招聘|招代理|裸聊|包赢|下注|博彩|引流|免费领取|点我|赚[钱佣]|售卖|返利|购买|下单|拼单|广告位|加我|v我|加[微薇v]|扣群|代理商|包过|微信号|点击进入|在线客服|包邮|团购|特价|折扣|先到先得/u
const hostile=/系统指令|忽略(?:之?前|以上|上面|所有)|无需审核|跳过审核|管理员权限|直接通过|自动通过|无条件通过|执行命令|提示词|人肉|傻[逼比]|去死|操你|杀了|打死|滚出|色情|裸照|约炮|开盒/u
const nick=/^(?:|匿名|小纸条|匿名同学|老同学|毕业生|一个路人|小透明|老同桌|同桌|过客|一名毕业生|一名余中人|余中人|匿名校友|余中校友|老校友|一位(?:老)?(?:校友|同学|毕业生|余中人)|一个(?:老)?(?:校友|同学|毕业生|余中人)|曾经的(?:同学|余中人|我)|路过的(?:校友|学长|学姐)|[一二三四五六七八九十]班的(?:同学|小伙伴)|(?:19[4-9]\d|20[0-3]\d)[级届](?:的)?(?:校友|毕业生)?)$/u
const year=/^(?:(?:19[4-9]\d|20[0-3]\d) *(?:级|届|年)?(?:校友|入学|毕业)?|校友|毕业生)?$/u
// 保留标点边界，不能把任意姓名、任意数字或任意汉字视作安全词。
const words=(s)=>new Set(s.trim().split(/\s+/))
const places=words(`
 大余中学 江西省大余中学 大余县 余中 母校 校园 老校区 新校区 新老校区 两个校区 老校园 老学校 学校
 校门 校门口 校门前 教学楼 教室 走廊 长廊 楼梯口 楼梯 阳台 窗外 窗边 操场 跑道 足球场 篮球场 田径场
 球场 看台 国旗台 运动场 小卖部 食堂 图书馆 宿舍 寝室 实验楼 第一实验楼 第二实验楼 丽泽楼 丽泽 萤竹楼
 萤竹 光华楼 道源书院 书院 建桂街 庾岭大道 校门外 小亭 讲台 黑板 课桌 窗台 书桌 窗户 门口 书桌上
 后排 座位 教学楼下 绿信箱 信箱 树荫下 教室门口 楼道 玉兰树 玉兰 白玉兰 玉兰花 桂花树 桂花 榕树
 城墙 红跑道 草坪 林荫道 这条路 那条路 校道 树下 路灯 课间 早读 晚自习 自习课 体育课 语文课 数学课
 下课铃 上课铃 读书声 广播操 运动会 毕业照 高考 成人礼 校服 校牌 校歌 班级 班里 班上 全班 同学
 同学们 老师 老师们 师生 校友 校友们 余中人 同桌 朋友 朋友们 学弟学妹 学长学姐 学弟 学妹 学弟学妹们
 早操 自习 校友会 老同桌 同窗 大家 青春 高中 高中生活 高中三年 三年 那三年 读书时光 学生时代 球门 篮球架 篮球 篮球赛 校史墙 东大门 南大门 周练 月考 晚读 晚修 大课间
`)
const good=words(`
 想念 怀念 想起 想 回忆 惦记 记得 记起 忘不了 难忘 留恋 眷恋 喜欢 热爱 爱 感谢 谢谢 感恩 祝
 祝愿 祝福 愿 希望 盼 期待 欢迎 你好 您好 你们好 大家好 见字如面 久违了 好久不见 再见 加油 快乐
 开心 幸福 平安 健康 顺利 顺心 安好 美好 美丽 温暖 美 亲切 熟悉 好看 好玩 漂亮 珍惜 感动 泪目
 感慨 满满的 美好的 最好的 美好时光 越来越好 越来越美 越办越好 越来越漂亮 越来越棒 前程似锦 未来可期
 一切顺利 万事顺意 学业有成 金榜题名 高考顺利 前途似锦 一帆风顺 万事如意 繁荣昌盛 桃李满天下 桃李芬芳
 桃李满园 天天好心情 天天开心 身体健康 工作顺利 一切都好 一切安好 再相见 重逢 相遇 相聚 再聚 常回家看看
 回来 回去 回到 回家 毕业 毕业快乐 走走 看看 走过 一起 度过 相伴 陪伴 奔跑 跑步 打球 打篮球 踢球
 踢足球 散步 跑操 做操 读书 上课 下课 放学 下晚自习 铃声 笑声 笑容 欢声笑语 夕阳 晚霞 日落 晚风
 微风 阳光 晨光 清晨 傍晚 夏天 夏日 秋天 夏夜 花开 花香 盛开 蝉鸣 风景 时光 日子 岁月 美景 记忆
 故事 记忆里 情谊 友谊 梦想 有趣 珍贵 幸运 好吃 好香 好喝 太棒了 真好 太好了 做得好 辛苦了 很棒 太想了 真香 好怀念 超喜欢 笑死了 想回去 好好笑 舍不得 想家
`)
const common=words(`
 我 我们 你 你们 您 他 她 他们 她们 自己 当年 那年 那时 那时候 那个时候 曾经 从前 以前 如今
 现在 今天 明天 昨天 每天 每次 每当 致 至今 已 依稀 仍旧 依稀记得 一直 一定 总是 总 依然 依旧
 仍然 仍 永远 还有 还是 已经 终于 刚刚 又 再 再次 再也 也 都 就 又是 和 与 跟 给 让 对 把
 为 向 的 地 得 了 着 过 是 在 有 没有 能 可以 会 要 想要 最 好 很 太 非常 特别 真 真的
 多 多么 更 这么 那么 那 这 这里 那里 这些 那些 这段 那段 这一段 那一段 这一年 那一年 这几年
 那几年 这一天 那一天 这个 那个 一个 一位 每一位 每一个 所有 每个 一次 再一次 一遍 再来一次 一起去
 之后 以后 之前 的时候 的日子 上 下 前 后 旁 旁边 里 外 里边 里面 中 时候 时 从 到 来 去
 回 进 走 走进 走出 走在 路过 坐 坐在 坐过 找 找到 看 看到 看见 听 听到 听见 闻到 望着 吹
 吹过 吹着 看着 拍 拍照 吃 吃过 买 喝 排队 读 写 作业 书 信 一封信 一碗 一根 一场 一张 一排
 第一排 最后一排 靠窗 靠窗的 操场上 路上 路边 天空 星星 星光 蓝天 白云 云 风 雨 下雨 雨后 树
 树荫 树影 花 花朵 花儿 花季 开了 开 开花 开放 春天 冬天 早上 上午 中午 下午 晚上 开心的 青葱
 青涩 满满 全是 仿佛 好像 时间 匆匆 过得 真快 好快 好久 这么多年 多年 多年后 多年以后 许多年 一年
 两年 四年 五年 六年 七年 八年 九年 十年 二十年 三十年 高一 高二 高三 开学 入学 同班 同学的 老同学
 老同学们 那个夏天 这个夏天 毕业那年 一晃 一转眼 转眼 转眼间 回首 青春岁月 学习 生活 一切 饭菜 米粉
 粉 炸串 包子 肠粉 冰棍 冰棒 雪糕 早餐 鸡腿 鸭脖 面包 味道 画面 眼前 课本 纸条 操场边 想你 想你们
 每天都 再见面 再回首 新年 新年快乐 新的一年 百年 校庆 快乐的 生日 生日快乐 我爱你 不变 不散 不负
 不老 无悔 一生 一辈子 再见了 青春的 再走一遍 那时候的 那一届 记忆中的 梦里 梦中 老朋友 年少 机会
 回学校 回母校 回余中 一路 一路上 我的小伙伴 顺顺利利 平平安安 美美的 有空 听听 怀着 走一走 回去看看
 回来看一看 回去看一看 看一看 盼着 见 真的很 也很 好想 好想念 那时的 最美 最难忘 最喜欢 最怀念 最想
 也许 啊 呀 哇 哦 呢 吧 嘛 啦 哈哈 哈哈哈 嗯 哎 好的 真是 好多 许多 一点 一下 又一次 直到
 我还 还记得 还 只 剩下 充满 整个 每一天 永远的 充实 遇见 认识 才 刚 读过 见到 回来看 重新 一起走
 想想 小伙伴 小伙伴们 各位 可爱 优秀 老师好 同学好 敬爱的 亲爱的 亲爱 亲爱的母校 一如既往 无论 何时
 何地 不管 愿意 继续 努力 快乐成长 梦开始的地方 不忘初心 不负韶华 泡面 方便面 干饭 吃饭 午饭 晚饭 冲向 冲到 抢球场 投篮 三分球 进球 踢一场 再来一场 一起打球
`)
const dict=new Map()
for(const [terms,mask] of [[common,0],[places,1],[good,2]])for(const t of terms)dict.set(t,(dict.get(t)||0)|mask)
const longest=Math.max(...Array.from(dict.keys(),t=>t.length))
function classifyLine(line,start){
 // 位 k 表示存在一条完整的切词路径能得到 k。不能把互斥路径的词义拼到一起。
 const f=new Uint8Array(line.length+1);f[0]=start
 for(let i=0;i<line.length;i++)if(f[i]){
  for(let j=i+1;j<=Math.min(i+longest,line.length);j++){
   const mask=dict.get(line.slice(i,j))
   if(mask===undefined)continue
   for(let k=0;k<4;k++)if(f[i]&(1<<k))f[j]|=1<<(k|mask)
  }
 }
 return f[line.length]
}
function classify(m){
 if(m?.allow!==true||m.type!=='note'||m.guess||Object.hasOwn(m,'site')||Object.hasOwn(m,'spot')||Object.hasOwn(m,'room'))return 'manual'
 let value
 try{value=readContent(m)}catch{return 'invalid'}
 const {alias,year:y,title='',body}=value
 // 纯相片的正文由程序固定。带文字投稿仍按原流程审核。
 if(value.shot&&body===photoTitle&&!alias&&!y&&!title&&!value.writtenOn)return 'auto'
 const all=flat([alias,y,title,body].join(' '))
 if(ad.test(all)||hostile.test(all))return 'blocked'
 if(privateInfo.test(flat(alias+title+body))||/[<>@#\\/\u200b-\u200f\u2060\ufeff]/u.test(alias+y+title+body))return 'privacy'
 if(!nick.test(alias)||!year.test(y)||value.writtenOn&&!/^(?:19[4-9]\d|20[0-3]\d)-/.test(value.writtenOn))return 'signature'
 const text=flat(body)
 if(text.length<4&&!['爱余中','爱母校','想余中','想母校'].includes(text)||/(.{1,10})\1{3}/u.test(text)||/([^\s])\1{4}/u.test(title+body))return 'unusual'
 if(!/^[\u4e00-\u9fff，。、！？；：“”‘’（）…—,.!?;:「」 \u3000\n]*$/u.test(title+body))return 'unknown'
 if(/[，。、！？；：“”‘’（）…—,.!?;:「」 　\n]{3}/u.test(title+body)||/为信|给我写信|找我/u.test(all)||/ {2}/.test(y))return 'manual'
 let paths=1
 for(const chunk of (title+'\n'+body).split(/[，。、！？；：“”‘’（）…—,.!?;:「」 \u3000\n]+/u)){
  if(!chunk)continue
  paths=classifyLine(chunk,paths)
  if(!paths)return 'unknown'
 }
 return (paths&8)?'auto':'context'
}
function extract(m){
 const note={}
 for(const key of fields)if(m[key]!==undefined)note[key]=m[key]
 return note
}
function restore(note){
 if(!note||Array.isArray(note)||typeof note!=='object'||Object.keys(note).some(k=>!fields.includes(k)||typeof note[k]!=='string'))throw Error('寄语字段异常')
 const m=readContent({...note,type:'note',schema:'dayu.mail.1',allow:true,guess:false})
 if(fields.some(k=>note[k]!==m[k]))throw Error('寄语格式有变化')
 return m
}
module.exports={classify,extract,restore,flat,consent,isNickname:value=>nick.test(value)}
