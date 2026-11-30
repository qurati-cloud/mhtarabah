// Procedural scenery presets; geometry is local and requires no external assets.
export const biomes=[
[0x9bcde8,0x387c49,'tree'],[0xf5d8a1,0xc79b58,'dune'],[0xb7cddd,0x78848c,'peak'],[0xbacbd8,0x8394a5,'building'],[0x5b5963,0x807166,'rock'],[0x8dd9ed,0x3c9e79,'palm'],[0xdcecf7,0xf1f6fa,'peak'],[0x9bd4df,0x5d9a8d,'waterfall'],[0xc5dfb0,0x8fa74b,'crop'],[0x9dc7dc,0x5b8299,'cargo'],[0xb3b9bf,0x8c9298,'factory'],[0x626c78,0x89949f,'arch'],[0xc5d9bc,0x8b9e67,'peak'],[0xa5d5e6,0x5e9aaf,'water'],[0xd4a391,0x8b5142,'volcano'],[0x807a78,0x9a8b70,'rock'],[0xb9d2e5,0x7b91a9,'tower'],[0xd7d8b5,0xb69a70,'house'],[0xe5b999,0xb58463,'rock'],[0xa5c6e9,0x668cae,'future']];
export function decorate(THREE,scene,layout,mesh,box,ball){const [sky,color,kind]=biomes[layout.biome];scene.background.setHex(sky);scene.fog.color.setHex(sky);const cone=new THREE.ConeGeometry(1,1,8);const cylinder=new THREE.CylinderGeometry(1,1,1,10);const add=(g,c,x,y,z,w,h,d)=>mesh(scene,g,c,x,y,z,w,h,d);
for(let i=0;i<layout.blocks.length;i++){const b=layout.blocks[i];if(!/^p\d+$/.test(b.id))continue;for(const side of [-1,1]){const x=b.x+side*(b.w/2+3+(i%3)),z=b.z,y=b.y-2;switch(kind){
case 'tree':case 'palm':add(cylinder,0x79553c,x,y+2,z,.22,4,.22);if(kind==='tree'){for(let j=0;j<3;j++)add(cone,j%2?0x477e46:color,x,y+3.3+j*.85,z,1.6-j*.32,2.1,1.6-j*.32);}else{for(let j=0;j<6;j++){const a=j*Math.PI/3;const leaf=add(ball,color,x+Math.cos(a)*.85,y+4.1,z+Math.sin(a)*.85,1.2,.15,.35);leaf.rotation.y=-a;leaf.rotation.z=-.18;}}break;
case 'dune':case 'rock':case 'peak':case 'volcano':add(kind==='dune'?ball:cone,color,x,y+1,z,2.8,kind==='peak'?8:4,3);if(kind==='volcano')add(cone,0xe86a35,x,y+3,z,.6,1,.6);break;
case 'crop':for(let j=0;j<3;j++)add(cone,color,x+j*.5,y+2,z,.3,1.8,.3);break;
case 'water':case 'waterfall':add(box,0x54b8d6,x,y,z,3,.15,4);if(kind==='waterfall')add(box,0x7dd7e8,x,y+2,z,1.2,4,.25);break;
case 'house':add(box,color,x,y+2,z,2.4,3,2.4);add(cone,0x9d5542,x,y+4,z,1.9,1.5,1.9);add(box,0x674a38,x,y+1.25,z-1.22,.65,1.5,.08);for(const dx of [-.75,.75])add(box,0xb9dce8,x+dx,y+2.5,z-1.23,.45,.65,.08);break;
case 'arch':add(box,color,x,y+2,z,.6,5,.7);add(box,color,x+side*.8,y+4.4,z,2,.5,.7);break;
default:{const h=kind==='tower'?9:kind==='cargo'?2:4+i%4;add(box,color,x,y+h/2,z,2.5,h,2.6);for(let j=1;j<h;j+=2)add(box,kind==='future'?0x72e5ff:0xc8e0e8,x,y+j,z-1.31,1.5,.5,.04);if(kind==='factory')add(cylinder,0x68747d,x,y+h+1,z,.4,2,.4);break;}
}}}return ()=>{cone.dispose();cylinder.dispose();};}
