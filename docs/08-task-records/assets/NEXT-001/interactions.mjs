import {createRequire} from 'node:module';
import {writeFile,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const root='/home/admin/personal-site',out=root+'/docs/08-task-records/assets/NEXT-001';
const require=createRequire(root+'/plugins/honor-sync/package.json');
const browser=await require('puppeteer-core').launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const checks=[],report={capturedAt:new Date().toISOString(),checks};
function check(name,pass,detail){checks.push({name,pass,detail});}
try{
 const page=await browser.newPage();
 await page.setViewport({width:390,height:844});
 const go=async n=>page.goto('https://121.43.229.40/personal/'+n+'.html',{waitUntil:'networkidle0'});
 await page.setViewport({width:1440,height:900});
 await go('index');
 await page.$eval('.hero',e=>e.dispatchEvent(new PointerEvent('pointermove',{clientX:100,clientY:100,pointerType:'mouse'})));
 check('hero pointer tilt',await page.$eval('.hero-art',e=>!!e.style.getPropertyValue('--tilt-x')));
 await page.$eval('.hero',e=>e.dispatchEvent(new PointerEvent('pointerleave')));
 check('hero pointer reset',await page.$eval('.hero-art',e=>e.style.getPropertyValue('--tilt-x')==='0deg'));
 await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
 await go('index');
 await page.$eval('.hero',e=>e.dispatchEvent(new PointerEvent('pointermove',{clientX:100,clientY:100,pointerType:'mouse'})));
 check('hero reduced motion',await page.$eval('.hero-art',e=>!e.style.getPropertyValue('--tilt-x')));
 await page.emulateMediaFeatures([]);
 await page.setViewport({width:390,height:844});
 await go('content');
 const filters=await page.$$eval('[data-filter]',es=>es.map(e=>e.dataset.filter));
 for(const f of filters){
  await page.click('[data-filter="'+f+'"]');
  const s=await page.evaluate(()=>({selected:document.querySelector('[data-filter][aria-pressed="true"]')?.dataset.filter,visible:[...document.querySelectorAll('[data-topic]')].filter(e=>!e.hidden).map(e=>e.dataset.topic)}));
  check('content filter '+f,s.selected===f&&(f==='all'||s.visible.length>0&&s.visible.every(t=>t.split(' ').includes(f))),s);
 }
 await go('lab');
 check('42 visualizer bars',await page.$$eval('.visualizer-bars > *',es=>es.length)===42);
 await page.click('#play-bars');
 check('visualizer starts',await page.$eval('.visualizer',e=>e.classList.contains('is-playing')));
 await page.click('#play-bars');
 check('visualizer pauses',await page.$eval('.visualizer',e=>!e.classList.contains('is-playing')));
 report.mobileOverflow=await page.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,elements:[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth).slice(0,8).map(e=>({tag:e.tagName,class:e.className,right:e.getBoundingClientRect().right}))}));
 await go('honor');
 await page.waitForSelector('.match-row');
 check('initial pagination 20',await page.$$eval('.match-row',es=>es.length)===20);
 await page.click('#show-more');
 check('pagination 40',await page.$$eval('.match-row',es=>es.length)===40);
 for(const result of ['win','loss']){
  await page.click('[data-result="'+result+'"]');
  check('result '+result,await page.$$eval('.match-row',(es,r)=>es.length>0&&es.every(e=>e.classList.contains(r)),result));
 }
 await page.click('[data-result="all"]');
 const hero=await page.$eval('#hero-filter',e=>e.options[1].value);
 await page.select('#hero-filter',hero);
 check('hero filter',await page.$$eval('.match-row b',(es,h)=>es.length>0&&es.every(e=>e.textContent===h),hero));
 await page.select('#hero-filter','all');
 const mode=await page.$eval('#mode-filter',e=>e.options[1].value);
 await page.select('#mode-filter',mode);
 check('mode filter',await page.$$eval('.match-row div > span',(es,m)=>es.length>0&&es.every(e=>e.textContent.startsWith(m+' /')),mode));
 await page.click('#load-sample');
 await page.waitForFunction(()=>document.querySelector('#honor-status').textContent.includes('虚构'));
 check('sample explicitly labeled',true);
 await page.evaluate(()=>{const dt=new DataTransfer();dt.items.add(new File(['<html>bad</html>'],'invalid.json',{type:'application/json'}));const e=document.querySelector('#honor-file');e.files=dt.files;e.dispatchEvent(new Event('change'));});
 await page.waitForFunction(()=>document.querySelector('#honor-status').textContent.startsWith('无法导入'));
 check('invalid import error',await page.$eval('#honor-dashboard',e=>e.hidden));
 const baseline=JSON.parse(await readFile(out+'/baseline.json','utf8'));
 const hashes=s=>s.trim().split('\n').map(l=>l.split(/\s+/)[0]);
 check('12 release hashes match source',JSON.stringify(hashes(baseline.releaseHashes))===JSON.stringify(hashes(baseline.sourceHashes)));
 report.resources=execFileSync('sh',['-c','nproc; free -m; df -h /home/admin; systemctl is-active honor-sync.service'],{encoding:'utf8'});
 await writeFile(out+'/interactions.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report));
 if(checks.some(c=>!c.pass))process.exitCode=1;
}finally{await browser.close();}
