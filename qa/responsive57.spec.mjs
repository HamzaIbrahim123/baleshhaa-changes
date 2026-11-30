import {test,expect} from '@playwright/test';
const sizes=[[320,568],[360,800],[390,844],[430,932],[667,375],[844,390],[768,1024],[820,1180],[1024,768],[1180,820],[1440,900]];
const url=(mode)=>'/qa57.html?mode='+mode;
async function noOverflow(page){const v=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));expect(v.scroll).toBeLessThanOrEqual(v.width+1)}
async function inside(el,page){const r=await el.boundingBox(),v=page.viewportSize();expect(r).not.toBeNull();expect(r.x).toBeGreaterThanOrEqual(-1);expect(r.x+r.width).toBeLessThanOrEqual(v.width+1)}
test.beforeEach(async({page})=>{await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.route('https://fonts.gstatic.com/**',r=>r.abort());await page.route('https://*.neon.tech/**',r=>r.abort())});
for(const [w,h] of sizes){
 test('board layout and controls '+w+'x'+h,async({page},testInfo)=>{
  await page.setViewportSize({width:w,height:h});await page.goto(url('guess'));
  const board=page.locator('.cn-card-grid'),cards=board.locator('.cn-word-card');await expect(cards).toHaveCount(25);await noOverflow(page);
  const grid=await board.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);expect(grid).toBe(5);
  const button=page.getByRole('button',{name:'تأكيد كرة القدم'});await expect(button).toBeVisible();const box=await button.boundingBox();
  if(w<=1100){expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44)}
  await inside(board,page);await inside(button,page);
  const overlap=await page.locator('.cn-word-card:has(.cn-card-confirm)').evaluate(e=>{const a=e.querySelector('.cn-card-confirm').getBoundingClientRect(),b=e.querySelector('.cn-card-word').getBoundingClientRect();return a.bottom>b.top+1&&a.top<b.bottom&&a.right>b.left&&a.left<b.right});expect(overlap).toBe(false);
  const clipped=await page.locator('.cn-word-card:not(.cn-revealed) .cn-card-word').evaluateAll(els=>els.filter(e=>e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1).length);expect(clipped).toBe(0);
  await page.screenshot({path:testInfo.outputPath('guess-'+w+'x'+h+'.png'),fullPage:true});
  await button.click();await expect(page.locator('[data-cn-card-id="2"] .cn-character-cover')).toBeVisible();
  await page.goto(url('clue'));await noOverflow(page);await expect(page.locator('.cn-count-options button')).toHaveCount(9);
  const clue=page.locator('.cn-turn-panel input');await clue.fill('مغامرة');await page.locator('.cn-count-options button').first().click();await expect(page.getByRole('button',{name:'إرسال التلميح'})).toBeEnabled();await inside(clue,page);
  await page.getByRole('button',{name:'كيف تلعب؟'}).click();await expect(page.locator('.cn-rules-dialog')).toBeVisible();await inside(page.locator('.cn-rules-dialog'),page);await page.getByRole('button',{name:'فهمت'}).click();
  await page.getByRole('button',{name:'إعدادات الصوت'}).click();await expect(page.locator('.cn-audio-dialog')).toBeVisible();await inside(page.locator('.cn-audio-dialog'),page);await page.getByRole('button',{name:'تم',exact:true}).click();
  await page.goto(url('result'));await noOverflow(page);await expect(page.getByRole('button',{name:'جولة جديدة'})).toBeVisible();await inside(page.locator('.cn-game-result'),page);
 });
 test('entry and join forms '+w+'x'+h,async({page},testInfo)=>{
  await page.setViewportSize({width:w,height:h});await page.goto(url('entry'));await noOverflow(page);await page.getByRole('button',{name:'الانضمام بكود'}).click();await expect(page.getByPlaceholder('8K4M2Q')).toBeVisible();await noOverflow(page);await inside(page.getByPlaceholder('8K4M2Q'),page);await page.screenshot({path:testInfo.outputPath('join-'+w+'x'+h+'.png'),fullPage:true});
 });
}
for(const [w,h] of [[320,568],[390,844],[667,375],[844,390],[768,1024],[1440,900]]){
 test('cinematic and mission overlays '+w+'x'+h,async({page},testInfo)=>{
  await page.setViewportSize({width:w,height:h});await page.goto(url('victory'));await expect(page.locator('.cn55-stage')).toBeVisible();await page.waitForTimeout(1600);await inside(page.locator('.cn55-title'),page);await page.screenshot({path:testInfo.outputPath('scene-'+w+'x'+h+'.png')});await page.waitForTimeout(3800);await expect(page.locator('.cn-victory-panel')).toBeVisible();const b=await page.locator('.cn-victory-panel').boundingBox();expect(b.y).toBeGreaterThanOrEqual(-1);expect(b.y+b.height).toBeLessThanOrEqual(h+1);await inside(page.locator('.cn-victory-panel'),page);
  await page.goto(url('mission'));await page.waitForTimeout(600);await expect(page.locator('.cn-mission-card')).toBeVisible();const m=await page.locator('.cn-mission-card').boundingBox();expect(m.y).toBeGreaterThanOrEqual(-1);expect(m.y+m.height).toBeLessThanOrEqual(h+1);
 });
}
