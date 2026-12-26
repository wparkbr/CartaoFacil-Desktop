import {copyFileSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const output=process.argv[2],ui=join(output,'ui');
mkdirSync(ui,{recursive:true});
for(const name of ['host.js','panel.html','panel.css','desktop.css','icon48.png','rosters.js','safety.js']){
 copyFileSync(join('ui',name),join(ui,name));
}
copyFileSync('ui/icon.ico',join(output,'icon.ico'));
const parts=['panel.js','bilingual.js','materials.js','selection.js'];
writeFileSync(join(ui,'panel.js'),parts.map(name=>readFileSync(join('ui',name),'utf8')).join('\n'));
for(const name of readdirSync(ui).filter(x=>x.endsWith('.js'))){
 execFileSync(process.execPath,['--input-type=module','--check'],{input:readFileSync(join(ui,name)),windowsHide:true});
}
