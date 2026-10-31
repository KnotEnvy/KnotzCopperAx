"""Owned alpha-thatch mip repair. Base image/geometry/pigments are immutable.

Basis' generated alpha-thatch mip chain loses coverage/colour in this kit.
Generate the same linear-light box chain as a PNG's GPU mipmaps; encode each
level as UASTC+zstd. Retain the original encoded base level exactly. Never run
Blender here. Called after the shared encoder, without modifying shared tools.
"""
import argparse
import os
import subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
NODE='/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node'
MIPS_JS=r"""
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import sharp from 'sharp';import{pathToFileURL}from'node:url';
const [source,output,png,encoderDir]=process.argv.slice(1);
const {encodeToKTX2}=await import(pathToFileURL(path.resolve(encoderDir,'dist/node/index.js')));
const{read,write}=await import(pathToFileURL(path.resolve(encoderDir,'node_modules/ktx-parse/dist/ktx-parse.modern.js'))).catch(()=>import('ktx-parse'));
const bytes=fs.readFileSync(source),n=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+n)),bin=bytes.subarray(28+n),image=doc.images.find(im=>im.name==='AshenHD_straw_fringe_RGBA');
if(!image)throw Error('Missing alpha reed image');const view=doc.bufferViews[image.bufferView],raw=bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength),container=read(new Uint8Array(raw));
const originalBase=Buffer.from(container.levels[0].levelData),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const {data,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
let pixels=Buffer.from(data),width=info.width,height=info.height;const levels=[container.levels[0]],report=[];
const toLinear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;},toSrgb=v=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055));
while(width>1||height>1){
 const nw=Math.max(1,width>>1),nh=Math.max(1,height>>1),next=Buffer.alloc(nw*nh*4);
 for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){
  const ids=[];for(let dy=0;dy<(height>1?2:1);dy++)for(let dx=0;dx<(width>1?2:1);dx++)ids.push(((y*2+dy)*width+x*2+dx)*4);
  for(let c=0;c<3;c++)next[(y*nw+x)*4+c]=toSrgb(ids.reduce((s,i)=>s+toLinear(pixels[i+c]),0)/ids.length);
  next[(y*nw+x)*4+3]=Math.round(ids.reduce((s,i)=>s+pixels[i+3],0)/ids.length);
 }
 width=nw;height=nh;pixels=next;
 const pngLevel=await sharp(pixels,{raw:{width,height,channels:4}}).png().toBuffer();
 const encoded=await encodeToKTX2(new Uint8Array(pngLevel),{isUASTC:true,generateMipmap:false,isNormalMap:false,isSetKTX2SRGBTransferFunc:true,isPerceptual:true,needSupercompression:true,enableRDO:false,qualityLevel:230,compressionLevel:2,
 imageDecoder:async buffer=>{const{data,info}=await sharp(buffer).ensureAlpha().raw().toBuffer({resolveWithObject:true});return{data:new Uint8Array(data),width:info.width,height:info.height};}});
 const single=read(encoded);levels.push(single.levels[0]);report.push({level:levels.length-1,width,height,bytes:single.levels[0].levelData.byteLength});
}
container.levels=levels;container.keyValue={...container.keyValue,KCA_mip_method:'linear-light 2x2 box; base level unchanged; no albedo lift'};
const fixed=Buffer.from(write(container,{keepWriter:true}));const checked=read(new Uint8Array(fixed));if(hash(Buffer.from(checked.levels[0].levelData))!==hash(originalBase))throw Error('Base-level bytes changed');
// Append instead of moving any meshopt buffer or another texture's bytes.
const pad=Buffer.alloc((4-bin.length%4)%4),newBin=Buffer.concat([bin,pad,fixed]);view.byteOffset=bin.length+pad.length;view.byteLength=fixed.length;doc.buffers[0].byteLength=newBin.length;
const j0=Buffer.from(JSON.stringify(doc)),j=Buffer.concat([j0,Buffer.alloc((4-j0.length%4)%4,32)]),b=Buffer.concat([newBin,Buffer.alloc((4-newBin.length%4)%4)]),head=Buffer.alloc(20),bh=Buffer.alloc(8);head.writeUInt32LE(0x46546c67);head.writeUInt32LE(2,4);head.writeUInt32LE(28+j.length+b.length,8);head.writeUInt32LE(j.length,12);head.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(b.length);bh.writeUInt32LE(0x004e4942,4);
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,Buffer.concat([head,j,bh,b]));
const audit={source,output,image:image.name,method:'linear-light 2x2 box mip chain, separately UASTC+zstd encoded; original base level unchanged',baseLevelSha256:hash(originalBase),baseLevelUnchanged:true,geometryBytesUnchanged:true,oldKtxBytes:raw.length,newKtxBytes:fixed.length,levels:report,pigmentLift:false};
fs.writeFileSync(path.join(path.dirname(output),'thatch-mip-audit.json'),JSON.stringify(audit,null,2));console.log(JSON.stringify(audit));
"""
def repair(source,output,png,encoder,node=NODE):
    subprocess.run([node,'--input-type=module','-e',MIPS_JS,*[str(Path(p).resolve())for p in(source,output,png,encoder)]],cwd=ROOT,check=True)
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--source',required=True);ap.add_argument('--out',required=True);ap.add_argument('--png',required=True);ap.add_argument('--encoder',required=True);a=ap.parse_args();repair(a.source,a.out,a.png,a.encoder)
