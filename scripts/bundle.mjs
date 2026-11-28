import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const paths=['packages/core/model.js','packages/sports/profiles.js','packages/core/domain.js','modules/planner/repository.js','apps/web/main.js'];
const js=paths.map(p=>'// '+p+'\n'+readFileSync('dist/'+p,'utf8').replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')).join('\n');
if(/<\/script/i.test(js))throw Error('script closing delimiter');
const css=readFileSync('dist/apps/web/style.css','utf8');const html=readFileSync('dist/apps/web/index.html','utf8').replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="./main.js"></script>',()=>'<script type="module">\n'+js+'\n</script>');
mkdirSync('release',{recursive:true});writeFileSync('release/index.html',html);writeFileSync('release/bundle-check.mjs',js);console.log('Bundle: release/index.html');
