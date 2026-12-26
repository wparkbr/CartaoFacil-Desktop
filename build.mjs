import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const output=process.argv[2];
const ui=join(output,'ui'),scripts=join(output,'scripts');
for(const dir of [ui,scripts])mkdirSync(dir,{recursive:true});
for(const name of ['host.js','panel.html','panel.css','desktop.css','icon48.png','kakao.js','rosters.js']){
 copyFileSync(join('ui',name),join(ui,name));
}
copyFileSync('ui/icon.ico',join(output,'icon.ico'));
for(const name of ['directoryTask.js','visibleChats.js','sendOne.js']){
 copyFileSync(join('whatsapp',name),join(scripts,name));
}
// These views share the same transient contact list and compose session.
const parts=['panel.js','bilingual.js','selection.js','materials.js','sequence.js'];
writeFileSync(join(ui,'panel.js'),parts.map(name=>readFileSync(join('ui',name),'utf8')).join('\n'));
