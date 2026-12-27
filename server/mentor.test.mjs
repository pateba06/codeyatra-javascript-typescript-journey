import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createMentor} from './mentor.mjs';
import {readFileSync} from 'node:fs';

test('mentor: mock online session, confirmation, progress tracking and context',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE lessons(id TEXT PRIMARY KEY,content TEXT NOT NULL); CREATE TABLE attempts(lesson TEXT,approach TEXT,passed INTEGER,created TEXT); CREATE TABLE drafts(code TEXT); INSERT INTO drafts VALUES('PRIVATE_DRAFT_MARKER');");
 const seed=JSON.parse(readFileSync(new URL('../data/lessons.json',import.meta.url),'utf8')).find(l=>l.id==='spread');
 const insert=db.prepare('INSERT INTO lessons VALUES(?,?)');insert.run(seed.id,JSON.stringify(seed));let calls=0;
 const list=()=>db.prepare('SELECT content FROM lessons').all().map(r=>JSON.parse(r.content));
 const getLesson=id=>{const r=db.prepare('SELECT content FROM lessons WHERE id=?').get(id);return r&&JSON.parse(r.content)};
 let nextNew=false;
 const mentor=createMentor({db,history:{currentLesson:'spread',asOf:'2026-12-26',milestones:['Lessons 1–7 confirmed'],weaknesses:['Return types'],plan:['Spread practice']},list,getLesson,insert,lessonSchema:{type:'object'},categories:['Modern JavaScript'],neutralContent:()=>{},validateGenerated:()=>({...seed,id:'generated-test',title:'Destructuring'}),onlineChat:async(prompt,schema,name,max,instructions)=>{
  calls++;assert.ok(instructions.includes('Do not execute code'));assert.ok(!prompt.includes('PRIVATE_DRAFT_MARKER'));
  const p=JSON.parse(prompt);
  if(name==='daily_study_plan'){
   assert.ok(p.context.historicalCheckpoint.milestones.includes('Lessons 1–7 confirmed'));
   return JSON.stringify({lessonId:nextNew?'':'spread',category:'Modern JavaScript',newLesson:nextNew?{title:'Destructuring'}:null,reason:'Continue from the checkpoint.',revisionQuestions:['What does find return?'],interviewQuestions:['Explain shallow copying.'],practiceGoal:'Copy an array.'});
  }
  assert.equal(name,'mentor_reply');assert.equal(p.stage,'revision');assert.ok(p.learnerMessage);
  return JSON.stringify({reply:'Good attempt. Consider the no-match case.',revisionFocus:'Review undefined return types.'});
 }});
 try{
  assert.equal(mentor.day('2026-12-26'),null);
  const preview=await mentor.start({day:'2026-12-26',mode:'preview'});assert.equal(preview.session.mode,'preview');assert.equal(calls,0);
  await assert.rejects(mentor.reply({sessionId:preview.session.id,confirmed:true,stage:'revision',message:'test'}));
  await assert.rejects(mentor.start({day:'2026-12-26',mode:'online',confirmed:false}));assert.equal(calls,0);
  const plan=await mentor.start({day:'2026-12-26',mode:'online',confirmed:true});assert.equal(calls,1);assert.equal(plan.lesson.id,'spread');assert.equal(plan.session.completedStages.length,0);
  const repeated=await mentor.start({day:'2026-12-26',mode:'online',confirmed:true});assert.equal(repeated.session.id,plan.session.id);assert.equal(calls,1);
  assert.equal(mentor.day('2026-12-26').session.mode,'online');
  const done=mentor.complete({sessionId:plan.session.id,stage:'revision',completed:true});assert.deepEqual(done.session.completedStages,['revision']);
  await assert.rejects(mentor.reply({sessionId:plan.session.id,confirmed:false,stage:'revision',message:'my answer'}));assert.equal(calls,1);
  const answer=await mentor.reply({sessionId:plan.session.id,confirmed:true,stage:'revision',message:'find returns one element'});assert.equal(calls,2);assert.equal(answer.messages.length,2);
  assert.ok(mentor.exportProgress().mentorRevisionSuggestions.includes('Review undefined return types.'));
  assert.ok(!JSON.stringify(mentor.exportProgress()).includes('PRIVATE_DRAFT_MARKER'));
  nextNew=true;const tomorrow=await mentor.start({day:'2026-12-27',mode:'online',confirmed:true});assert.equal(tomorrow.lesson.id,'generated-test');assert.equal(list().length,2);assert.equal(calls,3);
 }finally{db.close()}
});
