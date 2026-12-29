// Playwright 正常签收流程，兼容独立页面和更新版内嵌场景。
const assert=require('node:assert/strict')
module.exports=async function sign(scope,name,year,touch=false){
 const find=s=>scope.locator(s),tap=s=>touch?find(s).tap():find(s).click()
 await find('#receipt').waitFor()
 await find('#mailYearInput').fill(String(year))
 await find('#mailName').fill(name)
 await tap('#signMail')
 await find('#arrival:not(.opening) #turnMail').waitFor()
 assert.equal(await find('#coverYear').textContent(),String(year))
 assert.equal(await find('#coverAge').textContent(),+year===1923?'建校元年':'建校'+(year-1923)+'周年')
 assert.equal(await find('#turnMail').getAttribute('aria-pressed'),'false')
 await tap('#turnMail')
 assert((await find('#noticeText').textContent()).includes(name+'同学'))
 await tap('#makePortrait')
 await find('#appearance').waitFor()
 assert.equal(await find('[name=entry]').inputValue(),String(year))
 assert.equal(await find('[name=nickname]').inputValue(),name)
}
