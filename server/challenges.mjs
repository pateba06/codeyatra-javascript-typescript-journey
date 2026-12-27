import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

export const difficulties=['Basic','Easy','Medium','Hard'];
export const challengeApproaches=['js-traditional','js-modern','ts-traditional','ts-modern'];
const solutionKinds=['traditional','modern'];

export function validateChallenge(value){
  if(!value||typeof value!=='object')throw Error('Challenge must be an object.');
  const required=['id','title','difficulty','category','problem','starterJS','starterTS'];
  if(required.some(k=>typeof value[k]!=='string'||!value[k].trim())||!difficulties.includes(value.difficulty))throw Error('Challenge requires a valid id, title, difficulty and starter code.');
  if(!Array.isArray(value.concepts)||!value.concepts.length||!Array.isArray(value.requirements)||!value.requirements.length||!Array.isArray(value.inputExamples)||!value.inputExamples.length||!Array.isArray(value.constraints)||!value.constraints.length||!Array.isArray(value.tests)||!value.tests.length||!Array.isArray(value.hiddenTests)||!value.hiddenTests.length)throw Error('Challenge needs concepts, requirements, examples, constraints, visible tests and hidden tests.');
  if(value.tests.some(t=>!t||typeof t.name!=='string'||!('input' in t)||!('expected' in t))||value.hiddenTests.some(t=>!t||!('input' in t)||!('expected' in t)))throw Error('Every challenge test needs input and expected output.');
  if(!Array.isArray(value.solutions)||solutionKinds.some(kind=>!value.solutions.some(s=>s.kind===kind&&typeof s.code==='string'&&typeof s.explanation==='string'&&typeof s.timeComplexity==='string'&&typeof s.spaceComplexity==='string')))throw Error('Challenge needs hidden traditional and modern reference solutions with complexity.');
  if(/\b(mro|work orders?|aircraft maintenance|spare parts?)\b/i.test(JSON.stringify(value)))throw Error('Challenge examples must stay fictional and neutral.');
  return value;
}

export function initChallengeStore(db,seedPath){
  db.exec(`CREATE TABLE IF NOT EXISTS challenges(id TEXT PRIMARY KEY, content TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS challenge_drafts(challenge TEXT NOT NULL, approach TEXT NOT NULL, code TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(challenge,approach));
  CREATE TABLE IF NOT EXISTS challenge_attempts(id TEXT PRIMARY KEY, challenge TEXT NOT NULL, approach TEXT NOT NULL, passed INTEGER NOT NULL, results TEXT NOT NULL, created TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS challenge_mistakes(id TEXT PRIMARY KEY, challenge TEXT NOT NULL, approach TEXT NOT NULL, detail TEXT NOT NULL, created TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS challenge_progress(challenge TEXT PRIMARY KEY, status TEXT NOT NULL, attempts INTEGER NOT NULL, passed_tests INTEGER NOT NULL, total_tests INTEGER NOT NULL, updated TEXT NOT NULL);`);
  const insert=db.prepare('INSERT OR IGNORE INTO challenges VALUES(?,?)');
  const lookup=db.prepare('SELECT content FROM challenges WHERE id=?');
  const update=db.prepare('UPDATE challenges SET content=? WHERE id=?');
  const seeds=JSON.parse(readFileSync(seedPath,'utf8'));
  for(const challenge of seeds){validateChallenge(challenge);const old=lookup.get(challenge.id);if(!old)insert.run(challenge.id,JSON.stringify(challenge));else if(JSON.stringify(JSON.parse(old.content).starterJS)!==JSON.stringify(challenge.starterJS)||JSON.stringify(JSON.parse(old.content).starterTS)!==JSON.stringify(challenge.starterTS))update.run(JSON.stringify(challenge),challenge.id);}
}

export function challengeList(db){return db.prepare('SELECT content FROM challenges ORDER BY rowid').all().map(r=>JSON.parse(r.content));}
export function challengeById(db,id){const row=db.prepare('SELECT content FROM challenges WHERE id=?').get(id);return row?JSON.parse(row.content):null;}

export function challengeContext({db,history,lessons}){
  const attempts=db.prepare('SELECT challenge,approach,passed,results,created FROM challenge_attempts ORDER BY created DESC LIMIT 80').all();
  const mistakes=db.prepare('SELECT challenge,approach,detail,created FROM challenge_mistakes ORDER BY created DESC LIMIT 40').all();
  const progress=db.prepare('SELECT * FROM challenge_progress ORDER BY updated DESC').all();
  return {historicalCheckpoint:{milestones:history.milestones,weaknesses:history.weaknesses,roadmap:history.plan},completedConcepts:lessons.filter(l=>/practiced|demonstrated|correct|verified/i.test(l.status)).map(l=>({title:l.title,category:l.category,status:l.status})),challengeProgress:progress,recentUnsuccessfulAttempts:attempts.filter(a=>!a.passed).slice(0,20),recentMistakes:mistakes.slice(0,20)};
}

export function nextChallenge(db,history,lessons){
  const all=challengeList(db),progress=new Map(db.prepare('SELECT challenge,status FROM challenge_progress').all().map(x=>[x.challenge,x.status]));
  const failed=new Set(db.prepare('SELECT challenge FROM challenge_attempts WHERE passed=0 ORDER BY created DESC').all().map(x=>x.challenge));
  const revision=all.find(c=>failed.has(c.id)&&progress.get(c.id)!=='verified');
  const next=revision||all.find(c=>!progress.has(c.id));
  return {challenge:next||all[0]||null,reintroducing:!!revision,recommendedDifficulty:(revision||next)?.difficulty||'Basic',context:challengeContext({db,history,lessons})};
}

export function codexChallengePrompt({next,context}){
  return `Create one original JavaScript and TypeScript coding challenge for CodeYatra. Use only neutral fictional everyday examples. Do not use employer or confidential examples. The learner has completed concepts, weaknesses, unsuccessful attempts and challenge history in the context below. Reintroduce an unsuccessful challenge or a close practice variation before increasing difficulty. Never advance difficulty automatically; prefer ${next.recommendedDifficulty}. Begin with Basic arrays, strings, objects, loops and functions before advanced algorithms. Return only JSON matching this schema: ${JSON.stringify({id:'stable-kebab-id',title:'',difficulty:'Basic|Easy|Medium|Hard',category:'',concepts:[''],problem:'',requirements:[''],inputExamples:[{input:'',output:''}],constraints:[''],starterJS:'function solve(input) {}',starterTS:'function solve(input: unknown): unknown { }',tests:[{name:'',input:'',expected:''}],hiddenTests:[{input:'',expected:''}],solutions:[{kind:'traditional',title:'',explanation:'',code:'',timeComplexity:'O(...)',spaceComplexity:'O(...)'},{kind:'modern',title:'',explanation:'',code:'',timeComplexity:'O(...)',spaceComplexity:'O(...)'}],status:'Not attempted'})}. Keep reference solutions separate and hidden by default. Context: ${JSON.stringify(context)}`;
}

export function recordChallengeAttempt(db,{challenge,approach,passed,results,detail}){
  const now=new Date().toISOString(),id=randomUUID();
  db.exec('BEGIN');try{
    db.prepare('INSERT INTO challenge_attempts VALUES(?,?,?,?,?,?)').run(id,challenge,approach,passed?1:0,JSON.stringify(results||[]).slice(0,30000),now);
    const existing=db.prepare('SELECT attempts FROM challenge_progress WHERE challenge=?').get(challenge);
    const passedTests=Array.isArray(results)?results.filter(x=>x.passed).length:0;const total=Array.isArray(results)?results.length:0;
    db.prepare('INSERT INTO challenge_progress VALUES(?,?,?,?,?,?) ON CONFLICT(challenge) DO UPDATE SET status=excluded.status,attempts=excluded.attempts,passed_tests=excluded.passed_tests,total_tests=excluded.total_tests,updated=excluded.updated').run(challenge,passed?'verified':'practice',Number(existing?.attempts||0)+1,passedTests,total,now);
    if(!passed)db.prepare('INSERT INTO challenge_mistakes VALUES(?,?,?,?,?)').run(randomUUID(),challenge,approach,String(detail||'One or more challenge tests failed.').slice(0,1000),now);
    db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  return {id,challenge,approach,passed:passed?1:0,created:now};
}
