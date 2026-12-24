'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');const script=html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];const context={module:{exports:{}}};vm.runInNewContext(script,context);const E=context.module.exports;const cases=JSON.parse(html.match(/<script id="fixtures" type="application\/json">([\s\S]*?)<\/script>/)[1]);
let count=0;function check(name,fn){try{fn();count++;console.log('PASS',name)}catch(e){console.error('FAIL',name,e);process.exitCode=1;}}
for(const c of cases)check(c.id+' '+c.title,()=>{const r=E.analyze(c.resume,c.jd);assert.equal(r.band,c.expected);for(const [name,state] of Object.entries(c.expectedSkills))assert.equal(r.skills.find(x=>x.name===name)?.state,state,name);assert.ok(r.score>=0&&r.score<=100);assert.ok(r.format.score>=0&&r.format.score<=100);});
check('36 fixtures and 12 role families',()=>{assert.equal(cases.length,36);assert.equal(new Set(cases.map(c=>c.role)).size,12);assert.equal(new Set(cases.map(c=>c.id)).size,36);});
check('Alias recognition',()=>{assert.equal(E.resumeSkills('natural language processing and retrieval augmented generation').get('NLP').state,'Mentioned');assert.equal(E.resumeSkills('natural language processing and retrieval augmented generation').get('RAG').state,'Mentioned');});
check('Word boundary: SQL not inside NoSQL',()=>assert.equal(E.resumeSkills('NoSQL').has('SQL'),false));
check('Word boundary: JavaScript does not match JS embedded in other words',()=>assert.equal(E.resumeSkills('projectjs').has('JavaScript'),false));
check('Negation',()=>assert.equal(E.resumeSkills('No experience with Python, SQL').size,0));
check('Learning is partial evidence',()=>assert.equal(E.resumeSkills('Currently learning Python').get('Python').state,'Learning'));
check('Learning list',()=>assert.equal(E.resumeSkills('Learning NLP and RAG').get('RAG').state,'Learning'));
check('Independent positive evidence wins',()=>assert.equal(E.resumeSkills('Currently learning Python\n- Built an application with Python.').get('Python').state,'Mentioned'));
check('Preferred requirement has lower weight',()=>{const j=E.jobSkills('Required skills:\nPython\nPreferred skills:\nDocker');assert.equal(j.find(x=>x.name==='Python').weight,2);assert.equal(j.find(x=>x.name==='Docker').weight,1);});
check('Duplicate required and preferred concept uses higher weight',()=>assert.equal(E.jobSkills('Required:\nPython\nPreferred:\nPython').find(x=>x.name==='Python').weight,2));
check('No experience required is not a requirement',()=>assert.equal(E.jobSkills('No experience required in Kubernetes').length,0));
check('Empty input rejected',()=>assert.throws(()=>E.analyze('','')));
check('Unrecognized requirements fall back to lexical',()=>assert.equal(E.analyze('Community gardening and organizing weekend visitor activities','Gardening and planting flower beds at community events').coverage,null));
check('ATS headings and bullets',()=>assert.equal(E.ats(cases[0].resume+'\n- Verified 20 test cases using a repeatable review procedure. The documented workflow included explicit validation criteria and a summary of observations for future review.').checks.filter(x=>x.status==='Pass').length,8));
check('Malformed extraction quality',()=>assert.equal(E.ats('� � broken').checks.find(x=>x.id==='text').status,'Improve'));
check('Recommendation does not invent qualifications',()=>assert.ok(E.analyze(cases[2].resume,cases[2].jd).rec[0].text.includes('only if you actually have')));
check('Contact redaction keeps lexical comparison stable',()=>{const r=cases[0];assert.equal(E.analyze(r.resume,r.jd).sim.lexical,E.analyze(r.resume.replace('Alex Morgan | sample1@example.com','Different Name | another@example.org'),r.jd).sim.lexical)});
console.log(count+' checks passed');

// Optional real-browser regression, enabled in CI after building dist/.
if(process.env.CAREERLENS_UI==='1'){
(async()=>{
 const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
 const root=path.resolve('dist'), server=http.createServer((req,res)=>{
   const f=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));
   if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}
   const mime={'.html':'text/html','.mjs':'text/javascript','.json':'application/json','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream';
   res.setHeader('Content-Type',mime);fs.createReadStream(f).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true});
 try{
  fs.mkdirSync('test-results',{recursive:true});
  for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
   const page=await browser.newPage({viewport:{width,height},acceptDownloads:true});const errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.locator('#results').waitFor({state:'visible'});
   assert.ok(await page.locator('#metrics').innerText());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:'test-results/'+name+'-analyzer.png',fullPage:true});
   await page.locator('[data-skill="Missing"]').click();
   const download=page.waitForEvent('download');await page.locator('#export-json').click();assert.equal((await download).suggestedFilename(),'careerlens-report.json');
   await page.locator('[data-page="benchmark"]').click();await page.locator('#run-benchmark').click();
   assert.equal(await page.locator('#benchmark-table tr').count(),36);
   await page.locator('#bench-variant').selectOption('Mismatch');assert.equal(await page.locator('#benchmark-table tr').count(),12);
   await page.screenshot({path:'test-results/'+name+'-benchmark.png',fullPage:true});
   await page.locator('[data-case]').first().click();await page.locator('#results').waitFor({state:'visible'});
   await page.locator('#clear-resume').click();await page.locator('#analyze').click();await page.locator('#error').waitFor({state:'visible'});
   await page.locator('#file').setInputFiles({name:'resume.txt',mimeType:'text/plain',buffer:Buffer.from('Experience\\nBuilt Python and SQL tools. Skills: JavaScript and Git. Education: B.Tech.')});
   await page.waitForFunction(()=>document.getElementById('resume').value.includes('Python and SQL'));
   await page.locator('#analyze').click();await page.locator('#results').waitFor({state:'visible'});
   await page.locator('[data-page="method"]').click();await page.locator('#page-method').waitFor({state:'visible'});
   await page.screenshot({path:'test-results/'+name+'-method.png',fullPage:true});
   assert.deepEqual(errors,[]);await page.close();
   console.log(name+' browser regression passed');
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
}
