import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {challengeContext, codexChallengePrompt, initChallengeStore, nextChallenge, recordChallengeAttempt, challengeList} from './challenges.mjs';

function setup(){const db=new DatabaseSync(':memory:');initChallengeStore(db,resolve('data/challenges.json'));return db;}

test('challenge catalog seeds every difficulty with original structured tests',()=>{
 const db=setup();const rows=challengeList(db);assert.equal(rows.length,7);assert.deepEqual(new Set(rows.map(x=>x.difficulty)),new Set(['Basic','Easy','Medium','Hard']));assert.ok(rows.every(x=>x.inputExamples.every(example=>'output' in example||'expected' in example)));assert.ok(rows.every(x=>x.tests.length>=2&&x.hiddenTests.length>=2&&x.solutions.length>=2));db.close();
});

test('failed challenge records mistake and revision candidate without advancing difficulty',()=>{
 const db=setup();const history={milestones:['Arrays practiced'],weaknesses:['Return types'],plan:['Functions']};const lessons=[{title:'Arrays',category:'Arrays',status:'Practiced'}];const first=nextChallenge(db,history,lessons);assert.equal(first.recommendedDifficulty,'Basic');
 recordChallengeAttempt(db,{challenge:first.challenge.id,approach:'js-traditional',passed:false,results:[{passed:false}],detail:'Hidden edge case failed'});
 const again=nextChallenge(db,history,lessons);assert.equal(again.challenge.id,first.challenge.id);assert.equal(again.reintroducing,true);assert.equal(db.prepare('SELECT count(*) AS n FROM challenge_mistakes').get().n,1);assert.equal(db.prepare('SELECT status FROM challenge_progress').get().status,'practice');db.close();
});

test('Codex challenge prompt includes bounded learner context',()=>{
 const db=setup();const history={milestones:['Lessons 1–7 confirmed'],weaknesses:['Union type for find'],plan:['Sort practice']};const context=challengeContext({db,history,lessons:[{title:'find()',category:'Array methods',status:'Practiced'}]});const prompt=codexChallengePrompt({next:nextChallenge(db,history,[]),context});assert.ok(prompt.includes('Union type for find'));assert.ok(prompt.includes('Lessons 1–7 confirmed'));assert.ok(prompt.includes('Return only JSON'));db.close();
});
