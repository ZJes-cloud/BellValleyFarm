// Usage from this directory: node build.cjs ../game.html
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const sharp = require('sharp');
const here = __dirname;
const abs = (...items) => path.resolve(here, ...items);
const html = abs(process.argv[2] || '../game.html');
const exe = abs('BellValleySetup.exe');

async function makeIcon() {
  const sizes=[16,24,32,48,64,128,256];
  const images=await Promise.all(sizes.map(size => sharp(abs('../art/piro0.webp'))
    .resize(size,size,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}})
    .ensureAlpha().png().toBuffer()));
  fs.writeFileSync(abs('logo.png'),images[3]);
  const table=Buffer.alloc(6 + 16 * sizes.length);
  table.writeUInt16LE(1,2);
  table.writeUInt16LE(sizes.length,4);
  let offset=table.length;
  images.forEach((im,i) => {
    const n=6 + i*16;
    table[n]=table[n+1]=sizes[i]%256;
    table.writeUInt16LE(1,n+4);
    table.writeUInt16LE(32,n+6);
    table.writeUInt32LE(im.length,n+8);
    table.writeUInt32LE(offset,n+12);
    offset+=im.length;
  });
  fs.writeFileSync(abs('farm.ico'),Buffer.concat([table,...images]));
}
async function build() {
  if(process.platform!=='win32')throw new Error('Build on Windows with .NET Framework 4.x');
  const text=fs.readFileSync(html,'utf8');
  if(!/<html\b/i.test(text)||!/<\/html>/i.test(text)||!/<canvas\b/i.test(text))
    throw new Error('Expected a complete standalone game HTML: '+html);
  const csc=path.join(process.env.WINDIR,'Microsoft.NET','Framework','v4.0.30319','csc.exe');
  if(!fs.existsSync(csc))throw new Error('Compiler not found: '+csc);
  await makeIcon();
  const args=['/nologo','/target:winexe','/platform:anycpu','/codepage:65001','/optimize+',
    '/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:Microsoft.CSharp.dll','/resource:release-public.xml,public.xml','/resource:logo.png,logo.png','/win32icon:farm.ico','/resource:'+html+',game.html',
    '/out:'+exe,'Launcher.cs','Install.cs','Updater.cs','Desktop.cs','Lan.cs'];
  const res=spawnSync(csc,args,{cwd:here,windowsHide:true,stdio:'inherit'});
  if(res.error) throw res.error;
  if(res.status!==0)throw new Error('C# build failed: '+res.status);
  const bytes=fs.readFileSync(exe);
  if(bytes.indexOf(fs.readFileSync(html))<0)throw new Error('Embedded HTML did not match the input');
  console.log(JSON.stringify({exe,bytes:bytes.length,html,embeddedBytes:fs.statSync(html).size},null,2));
}
build().catch(e=>{console.error(e);process.exitCode=1});
