"""Owned HD hut codec/export helpers; no Blender invocation and no public writes.

Standalone verification / QA companion:
  python3 blender/stage1_hd_codec.py --finish encoded.hd.glb --out final.hd.glb --meta final.hd.json
  python3 blender/stage1_hd_codec.py --decode final.hd.glb --png-source authoring.glb --out decoded.glb
The build script calls encode_release for --release. All compression goes through
shared tools/hd/ktx2glb.mjs; Node snippets only restore mesh labels / decode QA.
"""
import argparse
import os
import shutil
import subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
NODE = '/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node'

FINISH_JS = r"""
// Keep the exact mesh/node-name contract after gltfpack; extract embedded KTX2
// studies for the handoff and record the final per-mesh triangle counts.
import fs from 'node:fs';
import path from 'node:path';
const [file,metaFile]=process.argv.slice(1);
const b=fs.readFileSync(file),n=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+n)),tail=b.subarray(20+n),bin=b.subarray(28+n);
for(const node of doc.nodes||[])if(node.mesh!==undefined)doc.meshes[node.mesh].name=node.name;
const raw=Buffer.from(JSON.stringify(doc)),js=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]),header=Buffer.alloc(20);
header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(20+js.length+tail.length,8);header.writeUInt32LE(js.length,12);header.writeUInt32LE(0x4e4f534a,16);
fs.writeFileSync(file,Buffer.concat([header,js,tail]));
const meta=JSON.parse(fs.readFileSync(metaFile)),triangles={};
for(const m of doc.meshes)triangles[m.name]=m.primitives.reduce((s,p)=>s+doc.accessors[p.indices].count/3,0);
meta.triangles=triangles;
meta.hd.codec={color:'UASTC+zstd',normal:'UASTC+zstd',geometry:'EXT_meshopt_compression; -cc -noq -kn -km -ke -kv',positionQuantization:false};
fs.writeFileSync(metaFile,JSON.stringify(meta,null,2));
const textureDir=path.join(path.dirname(file),'textures');fs.mkdirSync(textureDir,{recursive:true});
const textures=[];
for(const [i,im]of doc.images.entries()){
 const bv=doc.bufferViews[im.bufferView],data=bin.subarray(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength);
 if(im.mimeType!=='image/ktx2')throw Error('Non-KTX2 image');
 const name=(im.name||'image_'+i).replace(/[^a-zA-Z0-9_-]/g,'_')+'.ktx2',target=path.join(textureDir,name);
 fs.writeFileSync(target,data);textures.push({path:target,width:data.readUInt32LE(20),height:data.readUInt32LE(24),bytes:data.length});
}
const names=Object.keys(triangles);if(names.length!==15||new Set(names).size!==15)throw Error('Mesh names were merged');
const rep={file,bytes:fs.statSync(file).size,triangles,textures,extensionsRequired:doc.extensionsRequired};
fs.writeFileSync(path.join(path.dirname(file),'release-codec.json'),JSON.stringify(rep,null,2));console.log(JSON.stringify(rep));
"""

DECODE_JS = r"""
// Decode the shipped meshopt buffers for Blender's importer. KTX2 shader quality
// is checked in engine; this companion uses the original source PNG studies.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {MeshoptDecoder}=await import(pathToFileURL(path.resolve('node_modules/three/examples/jsm/libs/meshopt_decoder.module.js')));
await MeshoptDecoder.ready;
const [source,pngSource,out]=process.argv.slice(1);
function read(file){const b=fs.readFileSync(file),n=b.readUInt32LE(12);return {doc:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)};}
const {doc,bin}=read(source),png=read(pngSource),views=[];
let decoded=0;
for(const bv of doc.bufferViews){
 const e=bv.extensions?.EXT_meshopt_compression;
 if(e){const b=new Uint8Array(e.count*e.byteStride);MeshoptDecoder.decodeGltfBuffer(b,e.count,e.byteStride,bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter);views.push(Buffer.from(b));decoded++;delete bv.extensions.EXT_meshopt_compression;if(!Object.keys(bv.extensions).length)delete bv.extensions;}
 else views.push(Buffer.from(bin.subarray(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength)));
}
const texReport=[];
for(const im of doc.images){
 const original=png.doc.images.find(o=>o.name===im.name);
 if(!original)throw Error('Missing source PNG '+im.name);
 const pv=png.doc.bufferViews[original.bufferView],data=png.bin.subarray(pv.byteOffset||0,(pv.byteOffset||0)+pv.byteLength);
 const encoded=views[im.bufferView];
 texReport.push({name:im.name,mime:im.mimeType,width:encoded.readUInt32LE(20),height:encoded.readUInt32LE(24),bytes:encoded.length});
 views[im.bufferView]=data;im.mimeType=original.mimeType;
}
for(const tx of doc.textures){tx.source=tx.extensions.KHR_texture_basisu.source;delete tx.extensions.KHR_texture_basisu;if(!Object.keys(tx.extensions).length)delete tx.extensions;}
doc.extensionsUsed=(doc.extensionsUsed||[]).filter(x=>!['KHR_texture_basisu','EXT_meshopt_compression'].includes(x));
doc.extensionsRequired=(doc.extensionsRequired||[]).filter(x=>!['KHR_texture_basisu','EXT_meshopt_compression'].includes(x));
const chunks=[];let len=0;
for(let i=0;i<views.length;i++){const v=views[i],pad=(4-len%4)%4;if(pad){chunks.push(Buffer.alloc(pad));len+=pad;}doc.bufferViews[i].buffer=0;doc.bufferViews[i].byteOffset=len;doc.bufferViews[i].byteLength=v.length;chunks.push(v);len+=v.length;}
doc.buffers=[{byteLength:len}];
const j0=Buffer.from(JSON.stringify(doc)),j=Buffer.concat([j0,Buffer.alloc((4-j0.length%4)%4,32)]),b0=Buffer.concat(chunks),b=Buffer.concat([b0,Buffer.alloc((4-b0.length%4)%4)]),head=Buffer.alloc(20),bh=Buffer.alloc(8);
head.writeUInt32LE(0x46546c67);head.writeUInt32LE(2,4);head.writeUInt32LE(28+j.length+b.length,8);head.writeUInt32LE(j.length,12);head.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(b.length);bh.writeUInt32LE(0x004e4942,4);
fs.writeFileSync(out,Buffer.concat([head,j,bh,b]));
const report={source,out,sourceBytes:fs.statSync(source).size,decodedViews:decoded,images:texReport,positionTypes:doc.meshes.map(m=>({name:m.name,types:m.primitives.map(p=>doc.accessors[p.attributes.POSITION].componentType),rgba:m.primitives.every(p=>doc.accessors[p.attributes.COLOR_0].type==='VEC4')})),notes:'Geometry decoded losslessly by engine MeshoptDecoder; source PNG textures for Blender-only QA. KTX2 assessed in engine.'};
if(report.positionTypes.some(m=>m.types.some(t=>t!==5126)||!m.rgba))throw Error('Quantized positions or missing RGBA');
if(report.images.some(i=>i.mime!=='image/ktx2'||i.width>4096||i.height>4096))throw Error('Bad KTX2 image contract');
if(report.sourceBytes>60e6)throw Error('Release over 60 MB');
fs.writeFileSync(path.join(path.dirname(out),'codec-audit.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
"""

def finish_encoded(source, output, metadata, node=NODE):
    source, output, metadata = (str(Path(p).resolve()) for p in (source, output, metadata))
    Path(output).parent.mkdir(parents=True, exist_ok=True)
    if source != output:
        shutil.copyfile(source, output)
    subprocess.run([node, '--input-type=module', '-e', FINISH_JS, output, metadata], cwd=ROOT, check=True)


def decode_qa(source, png_source, output, node=NODE):
    params = [str(Path(p).resolve()) for p in (source, png_source, output)]
    subprocess.run([node, '--input-type=module', '-e', DECODE_JS, *params], cwd=ROOT, check=True)


def encode_release(source, metadata, output_dir, node=NODE, encoder=None, repair_alpha_mips=False):
    output_dir = Path(output_dir).resolve()
    encoded = output_dir / 'env_stage1_kit.ktx.hd.glb'
    output = output_dir / 'env_stage1_kit.hd.glb'
    cmd = [node, str(ROOT / 'tools/hd/ktx2glb.mjs'), str(Path(source).resolve()), str(encoded),
           '--mode', 'uastc', '--low', str(ROOT / 'public/assets/models/env_stage1_kit.glb'),
           '--id', 'env_stage1_kit', '--stage', '1']
    if encoder and Path(encoder).exists():
        cmd.extend(['--encoder', str(Path(encoder).resolve())])
    subprocess.run(cmd, cwd=ROOT, check=True)
    finish_encoded(encoded, output, metadata, node)
    if repair_alpha_mips:
        from stage1_hd_hut_mips import repair
        import json
        encoder_root = encoder if encoder and Path(encoder).exists() else ROOT / 'node_modules/ktx2-encoder'
        repair(output, output, output_dir / 'textures/AshenHD_straw_fringe_RGBA.png', encoder_root, node)
        finish_encoded(output, output, metadata, node)
        meta = json.loads(Path(metadata).read_text())
        meta['hd']['codec']['alphaMipChain'] = 'linear-light 2x2 box; original UASTC base unchanged; no albedo lift'
        Path(metadata).write_text(json.dumps(meta, indent=2))
    return str(output)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument('--finish')
    mode.add_argument('--decode')
    ap.add_argument('--out', required=True)
    ap.add_argument('--meta')
    ap.add_argument('--png-source')
    args = ap.parse_args()
    if args.finish:
        ap.error('--finish needs --meta') if not args.meta else finish_encoded(args.finish, args.out, args.meta)
    else:
        ap.error('--decode needs --png-source') if not args.png_source else decode_qa(args.decode, args.png_source, args.out)
