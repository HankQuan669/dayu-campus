// 成品外形尺寸（米），书名和出版社仅用于辨认。封面、书脊图案另行绘制。
const data=[
 ['语文','必修 上册','#c45043','#523737',.012],
 ['数学','A版 必修 第一册','#408aad','#183951',.014],
 ['英语','必修 第一册','#ec944a','#9b5136',.01],
 ['物理','必修 第一册','#7199ae','#1c3a59',.011],
 ['化学','必修 第一册','#ab87ac','#5c477d',.01],
 ['生物学','必修 1　分子与细胞','#73a258','#204c48',.011],
 ['地理','必修 第一册','#4b94ad','#305e75',.01],
 ['历史','必修 中外历史纲要（上）','#b87841','#6e3026',.013],
 ['思想政治','必修 1　中国特色社会主义','#bf5348','#723431',.009],
 ['5年高考 3年模拟','语文','#ce1234','#ffce46',.024],
 ['45套','高考数学','#1c549b','#ffcc38',.017],
 ['解题觉醒','高中物理','#92c92f','#35490d',.021],
 ['考点','高中化学','#18171d','#18b5d7',.018],
 ['金考卷','高考真题汇编　英语','#183474','#d74239',.013],
 ['一遍过','高中地理','#087e58','#f5e2b6',.017],
 ['周练试卷','高三年级','#f6f4ed','#437b8b',.009]
]
export const books=data.map(([title,volume,band,deep,thickness],i)=>({
 title,volume,band,deep,thickness,
 publisher:i<9?(i===3?'教育科学出版社':'人民教育出版社'):'',
 width:i===15?.21:i<9?.184:.195,height:i===15?.297:i<9?.26:.273
}))
export function arrangeBooks(put,x,z,modern,rng,how){
 const desk=modern?.789:.791
 if(how>0){
  const n=1+Math.floor(rng()*(modern?10:4))
  let y=desk
  for(let i=0;i<n;i++){
   const a=(rng()-.5)*.165,u=x-.022+rng()*.026,r=rng()
   let id=Math.floor(r*15)
   if(i===n-1&&n>=3&&r>.875)id=15
   const q=books[id]
   put(id,u,y+q.thickness/2,z+.131,a,false)
   y+=q.thickness
  }
 }
 if(how>1){
  let n=4+Math.floor(rng()*5),offset=-.254
  for(let i=0;i<n;i++){
   const k=rng(),dx=rng()*.016,id=Math.floor(rng()*15)
   const q=books[id]
   put(id,x-.087+dx,desk+q.height/2,z+offset+q.thickness/2,0,true)
   offset+=q.thickness+.0006+k*.0014
  }
 }
}
