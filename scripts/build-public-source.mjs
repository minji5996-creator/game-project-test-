// Small deployment entry point for a Vercel account without a Git integration.
// LUMIA_SOURCE_COMMIT pins the reviewed public source; never follow a moving branch.
import {execFileSync} from 'node:child_process';
import {mkdirSync,cpSync} from 'node:fs';
import {resolve} from 'node:path';
const commit=process.env.LUMIA_SOURCE_COMMIT;
if(!/^[a-f0-9]{40}$/.test(commit||''))throw Error('Set LUMIA_SOURCE_COMMIT to a full reviewed commit SHA.');
const source=resolve('.lumia-source');mkdirSync(source,{recursive:true});
const run=(command,args,cwd=source)=>execFileSync(command,args,{cwd,stdio:'inherit',shell:process.platform==='win32'&&command==='npm'});
run('git',['init']);
run('git',['fetch','--depth','1','https://github.com/minji5996-creator/game-project-test-.git',commit]);
run('git',['checkout','--detach','FETCH_HEAD']);
run('npm',['ci']);run('npm',['test']);run('npm',['run','build']);
cpSync(resolve(source,'dist'),resolve('dist'),{recursive:true});
console.log('Built reviewed Lumia source:',commit);
