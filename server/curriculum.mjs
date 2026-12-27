import {readFileSync} from 'node:fs';

export function loadCurriculum(path){return JSON.parse(readFileSync(path,'utf8'));}

function lessonStatus(lesson){const status=String(lesson?.status||'').toLowerCase();if(/available.*not completed/.test(status))return 'Not started';if(/mastered/.test(status))return 'Mastered';if(/independent|demonstrated|final solution correct|correct after guidance/.test(status))return 'Independently demonstrated';if(/revision due|verification pending|postponed|union types revision/.test(status))return 'Revision due';if(/practiced|guidance/.test(status))return 'Practiced with guidance';if(lesson)return 'Theory learned';return 'Not started';}

export function curriculumTopics(curriculum){return curriculum.categories.flatMap(category=>category.topics.map(topic=>({...topic,categoryId:category.id,categoryTitle:category.title}))).sort((a,b)=>a.order-b.order);}

export function getCurriculumProgress({curriculum,lessons,revisions=[]}){
 const byId=new Map(lessons.map(l=>[l.id,l]));const dueLessons=new Set(revisions.filter(r=>!r.completed_at&&r.scheduled_for.slice(0,10)<=new Date().toISOString().slice(0,10)).map(r=>r.lesson));
 return curriculumTopics(curriculum).map(topic=>{const linked=[...(topic.lessonIds||[]).map(id=>byId.get(id)),...lessons.filter(l=>l.curriculumTopicId===topic.id)].filter(Boolean);const unique=[...new Map(linked.map(l=>[l.id,l])).values()];let status=unique.reduce((best,lesson)=>{const rank={'Not started':0,'Theory learned':1,'Practiced with guidance':2,'Revision due':3,'Independently demonstrated':4,'Mastered':5};const next=lessonStatus(lesson);return rank[next]>rank[best]?next:best;},'Not started');if(unique.some(l=>dueLessons.has(l.id))&&status!=='Mastered'&&status!=='Independently demonstrated')status='Revision due';return {...topic,status,lessonAvailable:unique.length>0,lessonId:unique[0]?.id||null};});
}

export function curriculumQueues({curriculum,lessons,revisions=[]}){
 const progress=getCurriculumProgress({curriculum,lessons,revisions}),byId=new Map(progress.map(p=>[p.id,p]));
 const revision=progress.filter(p=>p.status==='Revision due');
 const pending=progress.filter(p=>['Theory learned','Practiced with guidance'].includes(p.status));
 const checkpoint=byId.get(curriculum.checkpointTopicId);const configured=byId.get(curriculum.nextNewTopicId);
 const eligible=topic=>topic?.status==='Not started'&&topic.prerequisites.every(id=>byId.get(id)?.status!=='Not started');
 const next=eligible(configured)?configured:progress.find(p=>p.order>(checkpoint?.order||0)&&eligible(p))||null;
 return {progress,revision,pending,next};
}

export function curriculumContext({curriculum,lessons,revisions,history}){
 const queues=curriculumQueues({curriculum,lessons,revisions});
 return {checkpoint:curriculum.checkpointTopicId,nextNewTopic:queues.next?.id||null,historicalMilestones:history.milestones,weaknesses:history.weaknesses,revisionQueue:queues.revision.map(x=>({id:x.id,title:x.title,status:x.status})),pendingPractice:queues.pending.map(x=>({id:x.id,title:x.title,status:x.status})),newLearning:queues.next?{id:queues.next.id,title:queues.next.title,difficulty:queues.next.difficulty}:null};
}
