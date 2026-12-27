// Local-only bridge for a coding assistant to author or import a lesson, using the running app.
import {readFileSync} from 'node:fs';
const [command,category,...rest]=process.argv.slice(2);
const port=Number(process.env.PORT||4317);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid local port');
if(!['prompt','import'].includes(command)||!category||!rest.length){
 console.error('Usage: npm run lesson -- prompt "Operators" "Arithmetic operators"\n       npm run lesson -- import "Operators" /path/to/lesson.json');process.exit(1);
}
const endpoint=command==='prompt'?'lesson-prompt':'import-lesson';
const payload=command==='prompt'?{category,topic:rest.join(' ')}:{category,content:readFileSync(rest[0],'utf8')};
const r=await fetch('http://127.0.0.1:'+port+'/api/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
const result=await r.json();
if(!r.ok){console.error(result.error||'Lesson request failed');process.exit(1)}
console.log(command==='prompt'?result.prompt:JSON.stringify({id:result.id,title:result.title,status:result.status,source:result.source},null,2));
