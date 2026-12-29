// 同一间教室可以在不同学年有不同用途。此处只保留房间信息，不含姓名与原始图片。
export const cohort='2019 级 · 2022 届'
export const enrolled='2019 年入学'
export const board='2019 级 · 分班图'
export const later='2022 或 2023 年'
const rows=[]
function add(id,usage,detail='',year=cohort,guess=false){
 rows.push(Object.freeze({id,year,usage,detail,guess}))
}
function row(prefix,items){
 items.forEach((usage,index)=>{
  if(usage)add(prefix+String(index+1),usage,usage.startsWith('逆天')?'校友在图中使用的班级昵称。':'',board)
 })
}
add('B101','19班（体艺班）','',board)
add('B102','18班（理科）','图上的后半句没有显示完整。',board,true)
add('B103','穿堂','平时空着，有时摆报纸、展柜或选科宣传资料。')
add('B104','办公室和17班','图中同时写了这两项，怎样分隔记不清了。',board,true)
add('B105','16班（理科）','',board)
add('B202','高一2班','刚入学时的教室。',enrolled)
row('B20',['3班（理科）','2班（理科）','办公室','逆天1班','逆天0班'])
row('B30',['7班（文科）','6班（文科）','办公室','5班（理科）','4班（理科）'])
row('B40',['12班（理科）','11班（理科）','10班（文科）','9班（文科）','8班（文科）'])
row('B50',[null,'13班（理科）','14班（理科）','15班（理科）'])
add('C101','阅览室','一楼中段。',board)
row('C20',['11班（理科）','12班（理科）','13班（理科）','14班（理科）','15班（理科）','数学办公室'])
row('C30',['逆天0班','逆天1班','2班（理科）','3班（理科）','4班（理科）','理综办公室'])
add('C406','文综办公室','',board)
add('C504','教室','记得黑板和 C505 的黑板隔着同一面墙。可能是高三复读班用过，年份记不准了。',later)
for(let n=1;n<=6;n++)add('C60'+n,'平时空着','偶尔用来考试。')
for(let id of ['E302','E303'])add(id,'实验室')
add('F103','平时空着','里面放着一些机器。')
add('F104','打印室')
add('F105','档案室、仓库','来这里领教科书。')
add('F204','团委学生会')
add('F205','团委办公室')
add('G103','领录取通知书','记得在这里领通知书，想不起当时的科室名。')
export const recollections=Object.freeze(rows.sort((a,b)=>a.id.localeCompare(b.id)))
