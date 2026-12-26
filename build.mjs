import {copyFileSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const output=process.argv[2],ui=join(output,'ui');
mkdirSync(ui,{recursive:true});
for(const name of ['i18n.js','host.js','panel.html','panel.css','desktop.css','icon48.png','rosters.js','safety.js']){
 copyFileSync(join('ui',name),join(ui,name));
}
// Keep the in-app terms and the distributed license in sync with the repository.
const license=readFileSync('LICENSE','utf8').replaceAll('\r','');
const split=license.indexOf('Português (Brasil) |');
if(split<0||!license.includes('한국어 |'))throw Error('Incomplete beta license');
copyFileSync('LICENSE',join(output,'ATOM-LICENSE.txt'));
const terms={ko:license.slice(license.indexOf('한국어 |'),split).trim(),'pt-BR':license.slice(split).trim()};
writeFileSync(join(ui,'license.js'),'export const terms='+JSON.stringify(terms)+';\n');
copyFileSync('ui/icon.ico',join(output,'icon.ico'));
const parts=['panel.js','bilingual.js','materials.js','selection.js'];
writeFileSync(join(ui,'panel.js'),parts.map(name=>readFileSync(join('ui',name),'utf8')).join('\n'));
for(const name of readdirSync(ui).filter(x=>x.endsWith('.js'))){
 execFileSync(process.execPath,['--input-type=module','--check'],{input:readFileSync(join(ui,name)),windowsHide:true});
}
