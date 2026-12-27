import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {buildStudyLibrary} from './study-library.mjs';

const curriculum=JSON.parse(readFileSync(new URL('../data/curriculum.json',import.meta.url),'utf8'));
const library=buildStudyLibrary(curriculum);

test('offline study library covers every non-challenge curriculum topic',()=>{
 const planned=curriculum.categories.filter(x=>x.id!=='coding-challenges').reduce((n,x)=>n+x.topics.length,0);
 assert.equal(library.length,planned);
 assert.ok(library.every(topic=>topic.status==='Available · not completed'));
 assert.ok(library.every(topic=>topic.workedExamples.length===4&&topic.solutions.length===4));
 assert.ok(library.every(topic=>topic.interviewQuestions.length===3&&topic.revisionSummary));
});

test('all offline worked examples and references compile and execute',()=>{
 let checked=0;
 for(const topic of library) for(const example of [...topic.workedExamples,...topic.solutions]){
  const isTs=/interface |: (number|string|Profile|RecordItem)\b/.test(example.code);
  const compiled=isTs?ts.transpileModule(example.code,{compilerOptions:{target:ts.ScriptTarget.ES2022,strict:true},reportDiagnostics:true}):{outputText:example.code,diagnostics:[]};
  assert.equal(compiled.diagnostics.length,0,topic.title);
  vm.runInNewContext(compiled.outputText,{console:{log(){}}},{timeout:1000});
  checked++;
 }
 assert.equal(checked,library.length*8);
});
