"""Generate AMD64 Windows COFF resource object from an existing ICO, using only Python stdlib.
Run from the project directory: python tools/make_icon_resource.py
Not needed for normal builds: the generated .syso is included.
"""
import struct as s
from pathlib import Path
root=Path(__file__).resolve().parents[1]
ico=(root/'assets/app-icon.ico').read_bytes()
zero,typ,n=s.unpack_from('<HHH',ico)
assert zero==0 and typ==1 and n>0
images=[]; group=bytearray(ico[:6])
for i in range(n):
    w,h,c,r,p,b,size,offset=s.unpack_from('<BBBBHHII',ico,6+i*16)
    assert offset+size<=len(ico)
    images.append(ico[offset:offset+size])
    group.extend(s.pack('<BBBBHHIH',w,h,c,r,p,b,size,i+1))
# Numeric resource tree: RT_ICON / ID / LANG; RT_GROUP_ICON / 101 / LANG.
# Offsets in directory entries are relative to .rsrc; data entries have RVA relocations.
buf=bytearray(); rel=[]
def reserve(k):
    pos=len(buf);buf.extend(bytes(k));return pos
def put(pos,fmt,*v):s.pack_into(fmt,buf,pos,*v)
def directory(items):
    pos=reserve(16+len(items)*8);put(pos,'<IIHHHH',0,0,0,0,0,len(items))
    for i,(ident,child) in enumerate(items):put(pos+16+8*i,'<II',ident,child)
    return pos
top=directory([(3,0),(14,0)])
icon_dir=directory([(i+1,0) for i in range(n)])
group_dir=directory([(101,0)])
put(top+20,'<I',icon_dir|0x80000000);put(top+28,'<I',group_dir|0x80000000)
for i,payload in enumerate(images+[bytes(group)]):
    lang=directory([(1033,0)])
    parent,idx=(icon_dir,i) if i<n else (group_dir,0)
    put(parent+20+idx*8,'<I',lang|0x80000000)
    entry=reserve(16);put(lang+20,'<I',entry)
    while len(buf)%4:buf.append(0)
    off=len(buf);buf.extend(payload)
    while len(buf)%4:buf.append(0)
    put(entry,'<IIII',off,len(payload),0,0)
    rel.append(entry)
# COFF file: one .rsrc section, one static section symbol, ADDR32NB relocations.
rawptr=20+40;relptr=rawptr+len(buf);symptr=relptr+10*len(rel)
header=s.pack('<HHIIIHH',0x8664,1,0,symptr,1,0,0)
sect=s.pack('<8sIIIIIIHHI',b'.rsrc\0\0\0',0,0,len(buf),rawptr,relptr,0,len(rel),0,0x40300040)
relocs=b''.join(s.pack('<IIH',o,0,3) for o in rel)
symbol=s.pack('<8sIhHBB',b'.rsrc\0\0\0',0,1,0,3,0)
(root/'app_icon_windows_amd64.syso').write_bytes(header+sect+buf+relocs+symbol+s.pack('<I',4))
print(f'Generated {n} icon sizes and group 101')
