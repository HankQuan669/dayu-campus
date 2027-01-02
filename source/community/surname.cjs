'use strict'
const {isNickname}=require('./guard.cjs')
// 只决定已获准公开的自由署名怎样显示，不判断投稿人是谁，也不改变公开数据或本机原稿。
const compound=/^(?:欧阳|司马|诸葛|上官|夏侯|东方|皇甫|尉迟|公孙|司徒|司空|慕容|宇文|长孙|令狐|闻人|端木|南宫|钟离|独孤|万俟|太史|司寇|西门|仲孙|闾丘)/u
const common=/^[赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于时傅皮卞齐康伍余元卜顾孟平黄和穆萧肖尹姚邵湛汪祁毛禹狄米贝明臧戴宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季贾路娄江童颜郭梅盛林刁钟徐邱丘骆高夏蔡田樊胡凌霍虞万支柯管卢莫经房解应宗丁邓单洪包左石崔龚程嵇邢滑裴陆荣翁甄封段巫焦侯刘詹龙叶黎白赖涂廖曾谭温易饶付阎闫欧甘宁文邝练连覃池辛卓]/u
function foldedName(value){
 if(typeof value!=='string'||!/^\p{Script=Han}{2,4}$/u.test(value)||isNickname(value)||/(同学|校友|学长|学姐|同桌|老师)$/.test(value))return null
 const chars=Array.from(value)
 if(chars.length===2&&!common.test(value))return null
 const keep=chars.length>2&&compound.test(value)?2:1
 return {surname:chars.slice(0,keep).join(''),given:chars.slice(keep).join(''),size:chars.length-keep}
}
module.exports={foldedName}
