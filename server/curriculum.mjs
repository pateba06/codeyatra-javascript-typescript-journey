import {readFileSync} from 'node:fs';

export function loadCurriculum(path){return JSON.parse(readFileSync(path,'utf8'));}

export const canonicalStatuses=['Not started','Theory done','Practiced','Mastered'];

function migratedStatus(lessons, attempts=[]){
 const raw=lessons.map(l=>String(l?.status||'')).join(' · ');
 if(/mastered/i.test(raw))return 'Mastered';
 if(attempts.some(a=>Number(a.passed)===1)||/practiced|independent|demonstrated|correct after guidance|verification pending|revision/i.test(raw))return 'Practiced';
 if(lessons.some(l=>l)&&!lessons.every(l=>/available(\s*·\s*not completed)?/i.test(String(l.status||''))))return 'Theory done';
 return 'Not started';
}

export function ensureTopicProgress(db,{curriculum,lessons,revisions=[]}){
 db.exec(`CREATE TABLE IF NOT EXISTS topic_progress(
  topic_id TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK(status IN ('Not started','Theory done','Practiced','Mastered')),
  historical_status TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'migration',
  mastered_confirmed INTEGER NOT NULL DEFAULT 0,
  updated TEXT NOT NULL
 )`);
 const all=curriculumTopics(curriculum), byLesson=new Map(lessons.map(l=>[l.id,l]));
 const attemptsByLesson=new Map();
 for(const row of db.prepare('SELECT lesson,passed FROM attempts').all()){
  const values=attemptsByLesson.get(row.lesson)||[];values.push(row);attemptsByLesson.set(row.lesson,values);
 }
 const upsert=db.prepare(`INSERT OR IGNORE INTO topic_progress(topic_id,status,historical_status,source,mastered_confirmed,updated) VALUES(?,?,?,?,?,?)`);
 const now=new Date().toISOString();
 for(const topic of all){
  const linked=[...(topic.lessonIds||[])].map(id=>byLesson.get(id)).filter(Boolean);
  const topicLessons=[...linked,...lessons.filter(l=>l.curriculumTopicId===topic.id)];
  const unique=[...new Map(topicLessons.map(l=>[l.id,l])).values()];
  const attempts=unique.flatMap(l=>attemptsByLesson.get(l.id)||[]);
  const historical=unique.map(l=>l.status).filter(Boolean).join(' · ');
  const status=migratedStatus(unique,attempts);
  upsert.run(topic.id,status,historical,'migration',status==='Mastered'?1:0,now);
 }
 return db.prepare('SELECT * FROM topic_progress ORDER BY topic_id').all();
}

export function topicProgressRows(db){return db.prepare('SELECT * FROM topic_progress ORDER BY topic_id').all();}

export function updateTopicProgressFromAttempt(db,{lesson,passed,topicList}){
 if(!passed)return null;
 const topic=topicList.find(t=>(t.lessonIds||[]).includes(lesson)||t.id===lesson);
 if(!topic)return null;
 const row=db.prepare('SELECT * FROM topic_progress WHERE topic_id=?').get(topic.id);
 if(!row||row.status==='Mastered')return row||null;
 const updated=new Date().toISOString();
 db.prepare("UPDATE topic_progress SET status='Practiced',source='local submission',updated=? WHERE topic_id=?").run(updated,topic.id);
 return db.prepare('SELECT * FROM topic_progress WHERE topic_id=?').get(topic.id);
}

export function confirmTopicMastery(db,topicId,confirmed){
 const row=db.prepare('SELECT * FROM topic_progress WHERE topic_id=?').get(topicId);
 if(!row)throw Error('Unknown curriculum topic');
 const status=confirmed?'Mastered':(row.status==='Mastered'?'Practiced':row.status);
 db.prepare('UPDATE topic_progress SET status=?, mastered_confirmed=?, source=?, updated=? WHERE topic_id=?').run(status,confirmed?1:0,'learner confirmation',new Date().toISOString(),topicId);
 return db.prepare('SELECT * FROM topic_progress WHERE topic_id=?').get(topicId);
}

function lessonStatus(lesson){const status=String(lesson?.status||'').toLowerCase();if(/available.*not completed/.test(status))return 'Not started';if(/mastered/.test(status))return 'Mastered';if(/independent|demonstrated|final solution correct|correct after guidance/.test(status))return 'Independently demonstrated';if(/revision due|verification pending|postponed|union types revision/.test(status))return 'Revision due';if(/practiced|guidance/.test(status))return 'Practiced with guidance';if(lesson)return 'Theory learned';return 'Not started';}

export function curriculumTopics(curriculum){return curriculum.categories.flatMap(category=>category.topics.map(topic=>({...topic,categoryId:category.id,categoryTitle:category.title}))).sort((a,b)=>a.order-b.order);}

export function getCurriculumProgress({curriculum,lessons,revisions=[],topicProgress=[]}){
 const byId=new Map(lessons.map(l=>[l.id,l]));const canonical=new Map(topicProgress.map(p=>[p.topic_id,p]));
 return curriculumTopics(curriculum).map(topic=>{const linked=[...(topic.lessonIds||[]).map(id=>byId.get(id)),...lessons.filter(l=>l.curriculumTopicId===topic.id)].filter(Boolean);const unique=[...new Map(linked.map(l=>[l.id,l])).values()];const saved=canonical.get(topic.id);if(!topicProgress.length){const dueLessons=new Set(revisions.filter(r=>!r.completed_at&&r.scheduled_for.slice(0,10)<=new Date().toISOString().slice(0,10)).map(r=>r.lesson));let status=unique.reduce((best,lesson)=>{const rank={'Not started':0,'Theory learned':1,'Practiced with guidance':2,'Revision due':3,'Independently demonstrated':4,'Mastered':5};const next=lessonStatus(lesson);return rank[next]>rank[best]?next:best;},'Not started');if(unique.some(l=>dueLessons.has(l.id))&&status!=='Mastered'&&status!=='Independently demonstrated')status='Revision due';return {...topic,status,lessonAvailable:unique.length>0,lessonId:unique[0]?.id||null};}const status=saved?.status||migratedStatus(unique);return {...topic,status,lessonAvailable:unique.length>0,lessonId:unique[0]?.id||null,historicalStatus:saved?.historical_status||'',progressSource:saved?.source||'derived'};});
}

export function curriculumQueues({curriculum,lessons,revisions=[],topicProgress=[]}){
 const progress=getCurriculumProgress({curriculum,lessons,revisions,topicProgress}),byId=new Map(progress.map(p=>[p.id,p]));
 if(!topicProgress.length){const revision=progress.filter(p=>p.status==='Revision due');const pending=progress.filter(p=>['Theory learned','Practiced with guidance'].includes(p.status));const checkpoint=byId.get(curriculum.checkpointTopicId);const configured=byId.get(curriculum.nextNewTopicId);const eligible=topic=>topic?.status==='Not started'&&topic.prerequisites.every(id=>byId.get(id)?.status!=='Not started');const next=eligible(configured)?configured:progress.find(p=>p.order>(checkpoint?.order||0)&&eligible(p))||null;return {progress,revision,pending,next};}
 const dueLessons=new Set(revisions.filter(r=>!r.completed_at&&r.scheduled_for.slice(0,10)<=new Date().toISOString().slice(0,10)).map(r=>r.lesson));
 const revision=progress.filter(p=>(p.lessonIds||[]).some(id=>dueLessons.has(id))||lessons.some(l=>l.curriculumTopicId===p.id&&dueLessons.has(l.id)));
 const pending=progress.filter(p=>['Theory done','Practiced'].includes(p.status)&&!revision.some(r=>r.id===p.id));
 const checkpoint=byId.get(curriculum.checkpointTopicId);const configured=byId.get(curriculum.nextNewTopicId);
 const eligible=topic=>topic?.status==='Not started'&&topic.prerequisites.every(id=>byId.get(id)?.status!=='Not started');
 const next=eligible(configured)?configured:progress.find(p=>p.order>(checkpoint?.order||0)&&eligible(p))||null;
 return {progress,revision,pending,next};
}

export function curriculumContext({curriculum,lessons,revisions,history}){
 const queues=curriculumQueues({curriculum,lessons,revisions});
 return {checkpoint:curriculum.checkpointTopicId,nextNewTopic:queues.next?.id||null,historicalMilestones:history.milestones,weaknesses:history.weaknesses,revisionQueue:queues.revision.map(x=>({id:x.id,title:x.title,status:x.status})),pendingPractice:queues.pending.map(x=>({id:x.id,title:x.title,status:x.status})),newLearning:queues.next?{id:queues.next.id,title:queues.next.title,difficulty:queues.next.difficulty}:null};
}
