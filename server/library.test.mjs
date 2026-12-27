import {test} from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import { mkdtempSync,rmSync,readFileSync } from 'node:fs';import { tmpdir } from 'node:os';import {join} from 'node:path';import vm from 'node:vm';import ts from 'typescript';
test('seed references match expected output',()=>{
 const lessons=JSON.parse(readFileSync(new URL('../data/lessons.json',import.meta.url),'utf8'));
 for(const l of lessons)for(const ref of l.solutions){
  const code=ref.kind.startsWith('ts')?ts.transpileModule(ref.code,{compilerOptions:{target:ts.ScriptTarget.ES2022,strict:true},reportDiagnostics:true}):{outputText:ref.code,diagnostics:[]};
  assert.equal(code.diagnostics.length,0,ref.title);let actual;vm.runInNewContext(code.outputText,{console:{log:x=>actual=x}},{timeout:1000});assert.equal(JSON.stringify(actual),JSON.stringify(l.expected),l.id+' '+ref.kind);
 }
});
test('all built-in worked examples execute',()=>{
 const lessons=JSON.parse(readFileSync(new URL('../data/lessons.json',import.meta.url),'utf8'));
 for(const l of lessons)for(const example of l.visualExamples){
  const source=example.code.includes('interface ')?ts.transpileModule(example.code,{compilerOptions:{target:ts.ScriptTarget.ES2022,strict:true},reportDiagnostics:true}):{outputText:example.code,diagnostics:[]};
  assert.equal(source.diagnostics.length,0,example.title);let count=0;vm.runInNewContext(source.outputText,{console:{log:()=>count++}},{timeout:1000});assert.ok(count>0,example.title);
 }
});
test('local server: history, persistence, AI opt-in',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sevak-test-'));const port=44317;const env={...process.env,PORT:String(port),JOURNEY_DATA_DIR:dir,OPENAI_API_KEY:'',OPENAI_MODEL:''};
 let child;const base='http://127.0.0.1:'+port;
 async function start(){child=spawn(process.execPath,['server/index.mjs'],{env,stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Server timeout')),5000);child.stdout.on('data',()=>{clearTimeout(timer);resolve()});child.once('error',reject);child.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code))})})}
 async function stop(){if(child&&child.exitCode===null){child.kill();await new Promise(r=>child.once('exit',r));}}
 async function req(path,method='GET',data){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});return [res.status,await res.json()]}
 try{await start();let [status,library]=await req('/api/library');assert.equal(status,200);assert.equal(library.lessons.length,29);assert.equal(library.studyMaterials.length,113);assert.equal(library.studyAudit.completeTutorials,113);assert.equal(library.studyAudit.remainingWork,0);assert.ok(library.lessons.every(l=>l.visualExamples?.length>=2&&l.tutorial?.sections?.length>=2));assert.equal((await req('/api/status'))[0],200);assert.equal(library.config.openai,false);assert.ok(['spread','data-types'].includes(library.history.currentLesson));assert.ok(library.history.milestones.length);
 assert.equal((await req('/api/drafts','PUT',{lesson:'spread',approach:'ts-modern',code:'const x = 1;'}))[0],200);
 assert.equal((await req('/api/attempts','POST',{lesson:'spread',approach:'ts-modern',passed:true}))[0],200);
 assert.equal((await req('/api/generate','POST',{topic:'test',confirmed:false,provider:'online'}))[0],400);
 assert.equal((await req('/api/generate','POST',{topic:'test',confirmed:true,provider:'online'}))[0],400);
 const [promptStatus,prompt]=await req('/api/example-prompt','POST',{lesson:'spread',preferences:'Use diagrams'});assert.equal(promptStatus,200);assert.ok(prompt.prompt.includes('Use diagrams'));
 const [studyPromptStatus,studyPrompt]=await req('/api/example-prompt','POST',{lesson:'platform-date-objects',preferences:'Use a simple date trace'});assert.equal(studyPromptStatus,200);assert.ok(studyPrompt.prompt.includes('Date objects'));
 const v={title:'A different example',description:'Copy two scores',steps:[{label:'Input',tone:'input',values:['1','2']},{label:'Output',tone:'output',values:['1','2']}],code:'console.log([... [1,2]])',takeaway:'The new array has the same values'};
 assert.equal((await req('/api/import-example','POST',{lesson:'spread',content:'invalid JSON'}))[0],400);
 const [importStatus,imported]=await req('/api/import-example','POST',{lesson:'spread',content:JSON.stringify(v)});assert.equal(importStatus,200);assert.equal(imported.visualExamples.at(-1).source,'Manual import · user supplied');
 assert.equal((await req('/api/enrich','POST',{lesson:'spread',provider:'online',confirmed:false}))[0],400);
 const [lpStatus,lp]=await req('/api/lesson-prompt','POST',{topic:'Custom example',category:'Operators'});assert.equal(lpStatus,200);assert.ok(lp.prompt.includes('SEPARATE independent coding challenge'));
 const baseLesson=library.lessons.find(x=>x.id==='arithmetic');
 const custom={title:'Arithmetic practice — custom',theory:baseLesson.theory,tutorial:baseLesson.tutorial,visualExamples:baseLesson.visualExamples,requirements:baseLesson.requirements,hints:baseLesson.hints,expectedJson:JSON.stringify(baseLesson.expected),starterJS:baseLesson.starterJS,starterTS:baseLesson.starterTS,solutions:baseLesson.solutions};
 const [customStatus,customLesson]=await req('/api/import-lesson','POST',{category:'Operators',content:JSON.stringify(custom)});assert.equal(customStatus,200);assert.ok(customLesson.source.includes('Imported lesson'));assert.equal(customLesson.category,'Operators');
 assert.equal((await req('/api/import-lesson','POST',{category:'Operators',content:JSON.stringify(custom)}))[0],400);
 assert.equal((await req('/api/import-lesson','POST',{category:'Operators',content:JSON.stringify({...custom,title:'Incomplete lesson',tutorial:undefined})}))[0],400);

 const date='2026-12-26';
 assert.equal((await req('/api/mentor/start','POST',{mode:'online',day:date,confirmed:false}))[0],400);
 assert.equal((await req('/api/mentor/start','POST',{mode:'online',day:date,confirmed:true}))[0],400);
 const [previewStatus,preview]=await req('/api/mentor/start','POST',{mode:'preview',day:date});assert.equal(previewStatus,200);assert.equal(preview.session.mode,'preview');
 assert.equal((await req('/api/mentor/stage','POST',{sessionId:preview.session.id,stage:'revision',completed:true}))[0],200);
 assert.equal((await req('/api/mentor/reply','POST',{sessionId:preview.session.id,stage:'revision',message:'test',confirmed:true}))[0],400);
 assert.equal((await req('/api/mentor/export'))[0],200);


 await stop();await start();assert.equal((await req('/api/drafts?lesson=spread'))[1][0].code,'const x = 1;');assert.equal((await req('/api/library'))[1].attempts.length,1);assert.equal((await req('/api/library'))[1].lessons.find(x=>x.id==='spread').visualExamples.length,3);assert.deepEqual((await req('/api/mentor/day?day=2026-12-26'))[1].session.completedStages,['revision']);
 }finally{await stop();rmSync(dir,{recursive:true,force:true})}
});

test('v1 upgrade archives old drafts and preserves run history',async()=>{
 const {DatabaseSync}=await import('node:sqlite');
 const {readdirSync}=await import('node:fs');
 const dir=mkdtempSync(join(tmpdir(),'sevak-migrate-'));const db=new DatabaseSync(join(dir,'journey.sqlite'));
 db.exec("CREATE TABLE lessons(id TEXT PRIMARY KEY,content TEXT NOT NULL); INSERT INTO lessons VALUES('legacy','{}'); CREATE TABLE drafts(lesson TEXT,approach TEXT,code TEXT,updated TEXT,PRIMARY KEY(lesson,approach)); INSERT INTO drafts VALUES('legacy','js-modern','old draft','yesterday'); CREATE TABLE attempts(id TEXT PRIMARY KEY, lesson TEXT,approach TEXT,passed INTEGER,created TEXT); INSERT INTO attempts VALUES('one','legacy','js-modern',1,'yesterday')");
 db.close();
 const child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:'44318',JOURNEY_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Timeout')),5000);child.stdout.once('data',()=>{clearTimeout(timer);resolve()});child.once('exit',c=>{clearTimeout(timer);reject(Error('Exit '+c))})});
  const lib=await (await fetch('http://127.0.0.1:44318/api/library')).json();
  assert.equal(lib.lessons.length,29);assert.equal(lib.attempts.length,1);
  const backup=readdirSync(dir).find(f=>f.startsWith('journey-v1-backup-'));assert.ok(backup);
  const archive=new DatabaseSync(join(dir,backup),{readOnly:true});assert.equal(archive.prepare('SELECT code FROM drafts').get().code,'old draft');archive.close();
 }finally{child.kill();await new Promise(r=>child.once('exit',r));rmSync(dir,{recursive:true,force:true});}
});

test('v0.4 upgrade enriches saved tutorials without overwriting content, drafts or sessions',async()=>{
 const {DatabaseSync}=await import('node:sqlite');
 const dir=mkdtempSync(join(tmpdir(),'sevak-v04-upgrade-'));
 const db=new DatabaseSync(join(dir,'journey.sqlite'));
 db.exec("PRAGMA user_version=2; CREATE TABLE lessons(id TEXT PRIMARY KEY,content TEXT NOT NULL); CREATE TABLE drafts(lesson TEXT,approach TEXT,code TEXT,updated TEXT,PRIMARY KEY(lesson,approach)); CREATE TABLE mentor_sessions(id TEXT PRIMARY KEY,day TEXT NOT NULL,mode TEXT NOT NULL,content TEXT NOT NULL,UNIQUE(day,mode));");
 const seed=JSON.parse(readFileSync(new URL('../data/lessons.json',import.meta.url),'utf8')).find(l=>l.id==='spread');
 const old={...seed,starterJS:'old custom starter',visualExamples:[seed.visualExamples[0],{...seed.visualExamples[0],title:'Saved custom worked example'}]};delete old.tutorial;
 db.prepare('INSERT INTO lessons VALUES (?,?)').run(old.id,JSON.stringify(old));
 db.prepare('INSERT INTO drafts VALUES (?,?,?,?)').run('spread','js-modern','my existing draft','2026-12-26');
 const session={id:'saved-session',day:'2026-12-26',mode:'preview',lessonId:'spread',completedStages:['revision'],reason:'Old checkpoint',revisionQuestions:['Old question'],interviewQuestions:['Old interview'],practiceGoal:'Old practice',created:'2026-12-26'};
 db.prepare('INSERT INTO mentor_sessions VALUES (?,?,?,?)').run(session.id,session.day,session.mode,JSON.stringify(session));db.close();
 const child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:'44319',JOURNEY_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Timeout')),5000);child.stdout.once('data',()=>{clearTimeout(timer);resolve()});child.once('exit',c=>{clearTimeout(timer);reject(Error('Exit '+c))})});
  const lib=await (await fetch('http://127.0.0.1:44319/api/library')).json();
  const upgraded=lib.lessons.find(x=>x.id==='spread');assert.equal(upgraded.starterJS,'old custom starter');assert.ok(upgraded.tutorial.sections.length>=2);assert.equal(upgraded.visualExamples.length,3);assert.ok(upgraded.visualExamples.some(v=>v.title==='Saved custom worked example'));
  const drafts=await (await fetch('http://127.0.0.1:44319/api/drafts?lesson=spread')).json();assert.equal(drafts[0].code,'my existing draft');
  const day=await (await fetch('http://127.0.0.1:44319/api/mentor/day?day=2026-12-26')).json();assert.equal(day.session.id,'saved-session');assert.deepEqual(day.session.completedStages,['revision']);
 }finally{child.kill();await new Promise(r=>child.once('exit',r));rmSync(dir,{recursive:true,force:true});}
});
