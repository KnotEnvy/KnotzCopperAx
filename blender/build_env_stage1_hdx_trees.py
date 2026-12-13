"""Builder C: four near and two far placeable dead trees, no Low dependencies."""
from pathlib import Path
import json
import math
import random
import sys
import time
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from stage1_hd_ground_common import args,reset,pbr,island_assert,recalc,export,counts,workbench_render,dump,ROOT

CONFIG=dict(seed=34111,near_heights=[8.5,7.5,9.5,6.5],near_radii=[.35,.32,.42,.29],
            near_budget=30000,far_budget=8000,far_heights=[7.5,6.5],atlas_size=2048)


class Tree:
    def __init__(self,seed,height,radius,far=False):
        self.rng=random.Random(seed);self.h=height;self.r=radius;self.far=far
        self.vertices=[];self.faces=[];self.uv=[];self.colors=[];self.parts=[]

    def tint(self,p):
        # Smooth base char tint, with subdued soot up the trunk, no emissive.
        q=min(1,max(0,(p.z-.08)/1.65));q=q*q*(3-2*q)
        return (.22+.64*q,.23+.62*q,.24+.59*q,1)

    def limb(self,points,radii,sides,label,parent=None,split=True):
        """Broad planar ring faces, longitudinal creases and irregular torn end plane."""
        pts=[Vector(p) for p in points];rng=self.rng;base=len(self.vertices)
        phase=rng.uniform(0,math.tau);n=len(pts);length=0
        initial_span=min(.94,math.tau*radii[0]/4.8)
        ucenter=rng.uniform(.025,.975-initial_span)+initial_span*.5
        vstart=rng.uniform(.03,.16)
        # Build in a consistent transport frame to avoid a tube twist at each kink.
        tangent=(pts[-1]-pts[0]).normalized()
        ax=Vector((0,0,1)) if abs(tangent.z)<.90 else Vector((0,1,0))
        side=tangent.cross(ax).normalized();up=tangent.cross(side).normalized()
        ring_jitter=[rng.uniform(.88,1.11) for _ in range(sides)]
        for i,p in enumerate(pts):
            if i:length+=(p-pts[i-1]).length
            t=i/(n-1)
            d=(pts[min(n-1,i+1)]-pts[max(0,i-1)]).normalized()
            s=(side-d*side.dot(d)).normalized();b=d.cross(s).normalized()
            for j in range(sides):
                a=phase+j/sides*math.tau
                # Each main section remains polygonal. Ring wobble is lengthwise, not round noise.
                rr=radii[i]*ring_jitter[j]*(1+.045*math.sin(t*4+j*.7))
                q=p+(s*math.cos(a)+b*math.sin(a))*rr
                if i==n-1 and split:q+=d*radii[i]*(.45 if j%3==0 else -.45 if j%3==1 else .04)
                self.vertices.append(q);self.colors.append(self.tint(q))
                span=min(.94,math.tau*radii[i]/4.8)
                self.uv.append((ucenter+span*(j/sides-.5),min(.975,vstart+length/12),ucenter+span*.5,j,sides))
        # Per-face UV coordinates are kept independently to retain a padded seam.
        for i in range(n-1):
            for j in range(sides):
                a=base+i*sides+j;b=base+i*sides+(j+1)%sides;c=b+sides;d=a+sides
                self.faces.append((a,b,c,d))
        # A recessed jagged cap gives split/burnt ends real radial planes.
        bot=len(self.vertices);self.vertices.append(pts[0]);self.colors.append(self.tint(pts[0]));self.uv.append((ucenter,vstart,ucenter,-1,sides))
        top=len(self.vertices);cap=pts[-1]-tangent*radii[-1]*.65
        self.vertices.append(cap);self.colors.append(tuple(c*.88 for c in self.tint(cap)[:3])+(1,));self.uv.append((ucenter,min(.975,vstart+length/12),ucenter,-1,sides))
        for j in range(sides):
            self.faces.append((bot,base+(j+1)%sides,base+j))
            self.faces.append((top,base+(n-1)*sides+j,base+(n-1)*sides+(j+1)%sides))
        self.parts.append(dict(label=label,parent=parent,vertex_range=[base,len(self.vertices)],
                               attachment='starts at parent centreline, penetrating parent volume' if parent else 'rooted at origin',
                               vertices=len(self.vertices)-base))
        return pts,radii

    def crooked(self,start,direction,length,rad,label,parent,segs=7,sides=8):
        p=Vector(start);d=Vector(direction).normalized();pts=[p.copy()];radii=[rad]
        for i in range(1,segs+1):
            # A few deliberate elbow angles; no smooth sausage bend.
            bend=Vector((self.rng.uniform(-.22,.22),self.rng.uniform(-.20,.20),self.rng.uniform(-.04,.14)))
            if i%2==0:d=(d+bend).normalized()
            p=p+d*(length/segs);pts.append(p.copy())
            t=i/segs;radii.append(rad*(1-.87*t)**.88)
        self.limb(pts,radii,sides,label,parent,True)
        return pts,radii

    def build_trunk(self):
        h=self.h;r=self.r;rng=self.rng
        # Different leaning, twisted outlines are authored by seed from the base upwards.
        leanx=rng.uniform(-.13,.14);leany=rng.uniform(-.08,.10)
        pts=[];radii=[]
        n=9 if not self.far else 7
        for i in range(n):
            t=i/(n-1);z=t*h*.91
            pts.append(Vector((leanx*z+math.sin(t*6+.5)*r*t*1.4,
                               leany*z+math.sin(t*4+1)*r*t*.9,z)))
            radii.append(r*(1-.82*t)**.77*(1+.55*(1-t)**8))
        self.limb(pts,radii,10 if not self.far else 7,'trunk',None,True)
        return pts,radii

    def build_roots(self,trunk):
        pts,radii=trunk;rng=self.rng;n=rng.randint(5,7) if not self.far else 4
        for j in range(n):
            a=j/n*math.tau+rng.uniform(-.25,.25);reach=self.r*rng.uniform(2.7,4.8)
            p=[Vector((0,0,.42)),Vector((math.cos(a)*self.r*1.2,math.sin(a)*self.r*1.2,.19)),
               Vector((math.cos(a)*reach*.72,math.sin(a)*reach*.72,.06)),
               Vector((math.cos(a)*reach,math.sin(a)*reach,0.035))]
            rr=[self.r*.60,self.r*.48,self.r*.22,self.r*.06]
            self.limb(p,rr,7 if not self.far else 5,f'root_{j}','trunk',False)

    def build_crown(self,trunk):
        pts,radii=trunk;rng=self.rng;nf=rng.randint(6,9) if not self.far else rng.randint(4,5)
        for j in range(nf):
            idx=min(len(pts)-2,2+j//2 if not self.far else 2+j//2)
            a=j*2.399+rng.uniform(-.4,.4)
            d=Vector((math.cos(a)*rng.uniform(.5,.95),math.sin(a)*rng.uniform(.5,.95),rng.uniform(.55,1.10)))
            L=self.h*rng.uniform(.24,.42)*(1-.025*j)
            rad=radii[idx]*rng.uniform(.54,.77)
            limb=self.crooked(pts[idx],d,L,rad,f'limb_{j}','trunk',8 if not self.far else 5,8 if not self.far else 6)
            cp,cr=limb
            for k in range(3 if not self.far else 2):
                at=min(len(cp)-2,3+k if not self.far else 2+k)
                ca=a+(1 if k%2 else -1)*rng.uniform(.6,1.2)
                cd=Vector((math.cos(ca)*.65,math.sin(ca)*.65,rng.uniform(.7,1.3)))
                child=self.crooked(cp[at],cd,L*rng.uniform(.35,.61),cr[at]*.63,
                                   f'fork_{j}_{k}',f'limb_{j}',5 if not self.far else 3,6 if not self.far else 4)
                if not self.far and k%2==0:
                    tp,tr=child
                    ta=ca+rng.uniform(-1,1)
                    self.crooked(tp[-3],(math.cos(ta)*.65,math.sin(ta)*.65,.8),L*rng.uniform(.15,.26),tr[-3]*.57,
                                  f'twig_{j}_{k}',f'fork_{j}_{k}',3,4)
        # Two shorter snapped burn stubs below the live-looking fork line.
        for j in range(2 if not self.far else 1):
            idx=2+j;a=rng.uniform(0,math.tau)
            self.crooked(pts[idx],(math.cos(a),math.sin(a),.28),self.h*.085,radii[idx]*.58,
                          f'split_stub_{j}','trunk',3,7 if not self.far else 5)

    def object(self,name,mat):
        self.build_crown(trunk:=self.build_trunk());self.build_roots(trunk)
        # Normalize height only; all variant origins remain their own trunk-base origin.
        top=max(p.z for p in self.vertices);scale=self.h/top
        verts=[(p.x,p.y,max(0,p.z*scale)) for p in self.vertices]
        me=bpy.data.meshes.new(name+'_faceted_bark');me.from_pydata(verts,[],self.faces);me.update()
        ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);me.materials.append(mat)
        recalc(ob)
        uv=me.uv_layers.new(name='UVMap');col=me.color_attributes.new(name='BarkTint',type='FLOAT_COLOR',domain='CORNER')
        for poly in me.polygons:
            # Flat polygonal faces + hard crease normals are intentional at every branch.
            poly.use_smooth=False
            chart=[self.uv[me.loops[li].vertex_index] for li in poly.loop_indices]
            wrap=any(c[3]==0 for c in chart) and any(c[3]==c[4]-1 for c in chart)
            for li in poly.loop_indices:
                vi=me.loops[li].vertex_index;u,v,end,j,sides=self.uv[vi]
                if wrap and j==0:u=end
                uv.data[li].uv=(u,v);col.data[li].color=self.colors[vi]
        ob['variantHeightMetres']=self.h;ob['placement']='origin at trunk base; +Y up in glTF; reuse Low placements'
        ob['construction']='flat polygonal sections, hard creases, split recessed caps; no cleanup removes islands'
        count=counts(ob);budget=CONFIG['far_budget'] if self.far else CONFIG['near_budget']
        assert count<=budget,(name,count,budget)
        islands=island_assert(ob,len(self.parts))
        return ob,dict(triangles=count,height=self.h,budget=budget,parts=self.parts,islands=islands)


def main():
    a=args('HD r34 dead trees');a.out.mkdir(parents=True,exist_ok=True);reset();t=time.time()
    atlas=a.field
    mat=pbr('Ashen_HD_dead_bark',{r:atlas/f'trees_{r}.png' for r in ['albedo','normal','orm']},True)
    objects=[];report={}
    for i,h in enumerate(CONFIG['near_heights']):
        ob,r=Tree(CONFIG['seed']+i*113,h,CONFIG['near_radii'][i]).object(f'tree_hd_{i}',mat)
        objects.append(ob);report[ob.name]=r
    for i,h in enumerate(CONFIG['far_heights']):
        ob,r=Tree(CONFIG['seed']+711+i*191,h,.29-i*.03,True).object(f'tree_far_hd_{i}',mat)
        objects.append(ob);report[ob.name]=r
    print('[trees-hd] all six variants/assertions complete',flush=True)
    path=a.out/'env_stage1_hdx_trees.hd.glb';export(objects,path)
    dump(a.out/'trees-build-report.json',dict(variants=report,total_triangles=sum(r['triangles'] for r in report.values()),seconds=time.time()-t,path=str(path)))
    dump(a.out/'env_stage1_hdx_trees.hd.json',dict(version=1,revision='hd-r34-C-ground',nodes=list(report),
         units='metres',up='+Y',origins='each mesh node origin is its own trunk base; all six exported at (0,0,0)',
         placement='clone tree_hd_0..3 using the existing tv/mid list; tree_far_hd_0..1 using farTv/far, retain s,sy,yaw,tilt; do not add the six overlapping library nodes directly',
         channels='baseColor sRGB bark+cavity; normal linear tangent RGB; ORM R=AO G=rough B=0; COLOR_0 linear base char multiplier',
         triangles={n:r['triangles'] for n,r in report.items()},atlas=[CONFIG['atlas_size']]*2))
    if a.renders:
        panels=ROOT/'progress/shots/hd-stage1/C';panels.mkdir(parents=True,exist_ok=True)
        for i,ob in enumerate(objects):ob.location.x=i*7.5
        workbench_render(panels/'trees-six-variants.png',(18,-32,9),(18,0,4),32,(1800,900),49)
        for ob in objects:ob.hide_render=True
        for ob in objects[:4]:
            ob.hide_render=False;cx=ob.location.x
            # Keep stage yaw/pitch, translate camera along its view ray to frame the tree.
            workbench_render(panels/f'{ob.name}-close.png',(cx,-25,8.6),(cx,0,4.43),32,(900,900))
            ob.hide_render=True
    print('[trees-hd] done',json.dumps({n:r['triangles'] for n,r in report.items()}),flush=True)


if __name__=='__main__':main()
