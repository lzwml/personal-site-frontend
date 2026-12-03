import {createRequire} from 'node:module';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const root='/home/admin/personal-site';
const out=root+'/docs/08-task-records/assets/NEXT-001';
await mkdir(out,{recursive:true});
const require=createRequire(root+'/plugins/honor-sync/package.json');
const browser=await require('puppeteer-core').launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const report={capturedAt:new Date().toISOString(),source:execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),release:execFileSync('readlink',['-f','/var/www/personal'],{encoding:'utf8'}).trim(),pages:[],routes:[]};
try {
 for(const width of [1440,390]) for(const name of ['index','content','projects','lab','now','honor']) {
  const page=await browser.newPage(); const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewport({width,height:width===390?844:900,deviceScaleFactor:1});
  const response=await page.goto('https://121.43.229.40/personal/'+name+'.html',{waitUntil:'networkidle0',timeout:25000});
  const state=await page.evaluate(()=>({title:document.title,heading:document.querySelector('h1')?.textContent,overflow:document.documentElement.scrollWidth>innerWidth,links:[...document.querySelectorAll('a')].map(a=>({text:a.textContent.trim(),href:a.getAttribute('href')})),controls:[...document.querySelectorAll('button,input,select')].map(e=>({tag:e.tagName,id:e.id,text:e.textContent.trim(),type:e.getAttribute('type')})),matches:document.querySelector('#stat-matches')?.textContent}));
  await page.screenshot({path:out+'/'+name+'-'+width+'.png',fullPage:true});
  report.pages.push({name,width,status:response.status(),errors,...state});
  await page.close();
 }
 for(const path of ['/personal/','/personal/settings/','/personal/settings/preview/','/personal/honor.data.json']) {
  const r=await fetch('https://121.43.229.40'+path);
  report.routes.push({path,status:r.status,type:r.headers.get('content-type')});
 }
 const files=['index.html','content.html','projects.html','lab.html','now.html','honor.html','styles.css','modern.css','honor.css','script.js','honor.js','honor.sample.json'];
 report.releaseHashes=execFileSync('sha256sum',files.map(f=>report.release+'/'+f),{encoding:'utf8'});
 report.sourceHashes=execFileSync('sha256sum',files.map(f=>root+'/'+f),{encoding:'utf8'});
 await writeFile(out+'/baseline.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({source:report.source,release:report.release,pages:report.pages.map(({name,width,status,overflow,errors})=>({name,width,status,overflow,errors})),routes:report.routes}));
}finally{await browser.close();}
