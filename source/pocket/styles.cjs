'use strict'
// 正式漫游和几何检查页使用相同的浮层定位，避免未设置样式的按钮挤占摇杆和跳跃区。
const fs=require('node:fs'),path=require('node:path')
module.exports=['phone','case','apps','ride'].map(k=>fs.readFileSync(path.join(__dirname,k+'.css'),'utf8')).join('\n')+require('./wallpaper.cjs')()
