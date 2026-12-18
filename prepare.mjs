import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createDecipheriv} from 'node:crypto';
const site='_site';
fs.mkdirSync(site);
const closed=process.argv[2]==='close';
const message=fs.readFileSync('expired.html','utf8');
fs.writeFileSync(site+'/expired.html',message);
fs.writeFileSync(site+'/404.html',message);
fs.writeFileSync(site+'/index.html',closed?message:message.replace('This preview has expired','Livinit 3D preview').replace('Contact Livinit to request a new link.','Use the full invitation link to open your preview.'));
if(!closed){
  const data=fs.readFileSync('preview.bin');
  const decipher=createDecipheriv('aes-256-gcm',Buffer.from(process.env.ARCHIVE_KEY,'hex'),data.subarray(0,12));
  decipher.setAuthTag(data.subarray(-16));
  const tar=Buffer.concat([decipher.update(data.subarray(12,-16)),decipher.final()]);
  if(!/^[a-f0-9]{24}$/.test(process.env.INVITATION))throw Error('Missing invitation');
  const dir=site+'/'+process.env.INVITATION;
  fs.mkdirSync(dir);
  execFileSync('tar',['-xzf','-','-C',dir],{input:tar});
  const source=fs.readFileSync(dir+'/rocker.html','utf8');
  const html=source.replaceAll('rocker.html?sku=', './?sku=')
    .replace('<body>','<body><div id="access"><style>body> :not(#access){display:none!important} #access{margin:35vh auto;text-align:center}</style>Checking preview access…</div>')
    .replace('<script type="module" src="./rocker.js?v=17"></script>','<script type="module" src="./access.js"></script>')
    .replace('<head>','<head><meta name="referrer" content="no-referrer">');
  if(!html.includes('src="./access.js"')||html.includes('src="./rocker.js'))throw Error('Viewer gate missing');
  fs.writeFileSync(dir+'/index.html',html);
  fs.unlinkSync(dir+'/rocker.html');
  fs.copyFileSync('access.js',dir+'/access.js');
  const starts=Math.floor(Date.now()/1000)*1000;
  const ends=starts+72*3600*1000;
  if(ends>Date.parse('2026-12-21T18:53:00Z'))throw Error('Outside planned release slot');
  fs.writeFileSync(dir+'/window.json',JSON.stringify({starts,ends}));
  console.log('Preview closes',new Date(ends).toISOString());
}

