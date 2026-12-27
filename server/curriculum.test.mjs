import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {loadCurriculum, curriculumQueues, getCurriculumProgress} from './curriculum.mjs';

const curriculum=loadCurriculum(resolve('data/curriculum.json'));
const lessons=JSON.parse(readFileSync(resolve('data/lessons.json'),'utf8'));

test('ordered curriculum selects Rest after the Spread checkpoint',()=>{
 const queues=curriculumQueues({curriculum,lessons,revisions:[]});
 assert.equal(queues.next?.id,'modern-rest');
 assert.equal(queues.next?.status,'Not started');
 assert.equal(queues.progress.find(x=>x.id==='modern-spread')?.status,'Theory learned');
});

test('independent demonstration does not reappear as new learning',()=>{
 const queues=curriculumQueues({curriculum,lessons,revisions:[]});
 assert.equal(queues.progress.find(x=>x.id==='arrays-chaining')?.status,'Independently demonstrated');
 assert.notEqual(queues.next?.id,'arrays-chaining');
});

test('revision and pending queues remain separate from new learning',()=>{
 const progress=getCurriculumProgress({curriculum,lessons,revisions:[]});
 const sort=progress.find(x=>x.id==='arrays-sort');
 const spread=progress.find(x=>x.id==='modern-spread');
 assert.equal(sort?.status,'Revision due');
 assert.equal(spread?.status,'Theory learned');
 const queues=curriculumQueues({curriculum,lessons,revisions:[]});
 assert.ok(queues.revision.some(x=>x.id==='arrays-sort'));
 assert.ok(queues.pending.some(x=>x.id==='modern-spread'));
 assert.equal(queues.next?.id,'modern-rest');
});

test('a newly imported lesson can be linked without changing historical lesson ids',()=>{
 const imported={id:'rest-imported',title:'Rest parameters',status:'Theory learned',curriculumTopicId:'modern-rest'};
 const progress=getCurriculumProgress({curriculum,lessons:[...lessons,imported],revisions:[]});
 const rest=progress.find(x=>x.id==='modern-rest');
 assert.equal(rest?.lessonAvailable,true);
 assert.equal(rest?.lessonId,'rest-imported');
 assert.equal(lessons.length,29);
});
