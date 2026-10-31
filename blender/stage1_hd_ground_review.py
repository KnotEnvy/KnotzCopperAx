"""Refresh neutral PBR evidence after a material-only refinement; never exports."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build_env_stage1_hdx_lane import build_lane
from stage1_hd_ground_common import args,reset,studio_render,ROOT


def main():
    a=args('C2 final material studio');reset();ob,report=build_lane(a)
    assert report['islands']['discarded_islands']==0
    for s,cx in enumerate([5.2,23.5,44.5]):
        studio_render(ROOT/f'progress/shots/hd-stage1/C2/lane-s{s}-neutral-studio.png',
                      (cx,-8,9),(cx,0,0),ortho=11)
    print('[C2 studio] final material, no export',report['triangles'],flush=True)


if __name__=='__main__':main()
