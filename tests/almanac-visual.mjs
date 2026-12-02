import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({channel:'msedge',headless:true});
const context=await browser.newContext({viewport:{width:1280,height:850},timezoneId:'Asia/Taipei'});
const p=await context.newPage(),target=process.env.CALENDAR_QA_URL || 'http://localhost:1420',dir=process.env.CALENDAR_QA_SHOTS || 'work/visual-qa';
await mkdir(dir,{recursive:true});
const snap=async n=>{await p.waitForTimeout(180);await p.screenshot({path:dir+'/'+n+'.png'});};
const btn=n=>p.getByRole('button',{name:n,exact:true});
const err=[];p.on('pageerror',e=>err.push(e.message));
try{
 await p.goto(target);await btn('新建日签').waitFor();await snap('01-empty');
 const today=await p.evaluate(()=>{const a=new Date();return [a.getFullYear(),String(a.getMonth()+1).padStart(2,'0'),String(a.getDate()).padStart(2,'0')].join('-')});
 await btn(today).click();await snap('02-quick');await btn('更多细节').click();
 await p.getByPlaceholder('有什么值得记住？').fill('装订样册');
 await snap('03-editor');await btn('保存日签').click();await p.getByRole('dialog').waitFor({state:'hidden'});
 await btn('日').click();await snap('04-day');await btn('年').click();await snap('05-year');await btn('月').click();await snap('06-month');
 await btn('跳到当天日签').click();assert.equal(await p.locator('.add-note-link').evaluate(n=>n===document.activeElement),true);
 await btn('编辑 装订样册').click();await p.getByPlaceholder('有什么值得记住？').fill('  ');await btn('保存日签').click();await p.getByRole('alert').waitFor();await snap('07-edit-error');await p.keyboard.press('Escape');
 await btn('删除 装订样册').click();await snap('08-delete');await btn('取消').click();
 await btn('设置').click();for (const [n,name] of ['通用','显示器','外观','日历','数据'].entries()){await btn(name).click();await snap('09-'+n);}
 for (const fmt of ['JSON','CSV']){const [dl]=await Promise.all([p.waitForEvent('download'),btn('导出 '+fmt).click()]);assert.ok(dl.suggestedFilename().endsWith('.'+fmt.toLowerCase()));await p.getByRole('status').waitFor();}
 await snap('10-success');await p.keyboard.press('Escape');
 await btn('设置').click();await btn('日历').click();await p.getByLabel('每周开始于').selectOption('0');await btn('保存设置').click();
 assert.deepEqual(await p.locator('.weekdays .weekend').allTextContents(),['日','六']);
 await p.evaluate(()=>localStorage.setItem('cds-browser-preview-v1','{BROKEN (isolated synthetic test)'));await p.reload();await p.getByRole('alert').waitFor();await snap('11-recoverable-error');
 await p.evaluate(()=>localStorage.setItem('cds-browser-preview-v1','[]'));await btn('重试').click();await p.getByRole('alert').waitFor({state:'hidden'});
 await p.setViewportSize({width:400,height:740});await btn('设置').click();await btn('外观').click();await snap('12-compact');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal(await p.getByRole('dialog').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);assert.deepEqual(err,[]);
 console.log('PASS all calendar surfaces and 16 synthetic screenshot states, functional navigation, editor validation, all five preferences, JSON+CSV download, Sunday-first logic, recoverable error, compact dialog.');
}finally{await browser.close();}
