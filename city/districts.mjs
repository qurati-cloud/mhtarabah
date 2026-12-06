export const districts=[
  {id:'harbor',title:'المرفأ',x:-111,z:87,color:0x4395a7,task:'أوصل الطرود الثلاثة', stops:['مخزن المرفأ','رصيف القوارب','مكتب الشحن']},
  {id:'beach',title:'الشاطئ',x:0,z:100,color:0x65aab6,task:'اجمع الأصداف الثلاث',stops:['المظلّة','الممشى','صخرة الشاطئ']},
  {id:'reserve',title:'المحمية',x:111,z:87,color:0x54834e,task:'ابحث عن علامات المحمية',stops:['علامة الأشجار','علامة البركة','علامة الممرّ']},
  {id:'farm',title:'المزرعة',x:-111,z:0,color:0x76914d,task:'انقل محصول المزرعة',stops:['الحقل','مخزن المحصول','بسطة الخضار']},
  {id:'garden',title:'الحديقة النباتية',x:111,z:0,color:0x589668,task:'رتّب مراحل الزراعة',tiles:['اغرس البذرة','اسقِ التربة','انتظر نموّ الشتلة']},
  {id:'science',title:'مركز العلوم',x:-111,z:-87,color:0x617ac2,task:'أكمل تحدّي العلوم',questions:[['ماذا يصبح الماء عندما يتجمّد؟','جليدًا','بخارًا'],['بماذا نقيس الحرارة؟','بميزان الحرارة','بالمسطرة'],['ما الذي يضيء لنا في النهار؟','الشمس','المصباح']]},
  {id:'space',title:'المرصد',x:0,z:-100,color:0x555d94,task:'أكمل تحدّي الفضاء',questions:[['ما الكوكب الذي نعيش عليه؟','الأرض','المريخ'],['أيّهما نجم؟','الشمس','القمر'],['بأي أداة نقرّب رؤية الأجرام البعيدة؟','المقراب','المجهر']]},
  {id:'museum',title:'المتحف',x:111,z:-87,color:0xb78b5c,task:'عُد إلى ترتيب المعروضات',tiles:['المعروض الأول','المعروض الثاني','المعروض الثالث','المعروض الرابع']},
  {id:'stadium',title:'الملعب',x:55,z:62,color:0xb97e50,task:'اجتز نقاط السباق بالترتيب',stops:['نقطة البداية','المنعطف','خط النهاية']},
  {id:'workshop',title:'الورشة',x:-55,z:62,color:0x9e7054,task:'رتّب خطوات بناء رفّ',tiles:['قِس طول الخشب','حدّد مواضع التثبيت','ركّب القطع','افحص ثبات الرفّ']},
  {id:'market',title:'السوق الكبير',x:55,z:-58,color:0xbd8065,task:'أكمل تحدّي السوق',questions:[['ثمن الخبز ٣ والفاكهة ٥. كم المجموع؟','٨','٧'],['دفعت ١٠ وثمن المشتريات ٨. كم الباقي؟','٢','٣'],['معك ٦. أيّ غرضين يمكنك شراؤهما؟','خبز بـ٣ وحليب بـ٣','حليب بـ٣ وتفاح بـ٥']]},
  {id:'post',title:'مكتب البريد',x:-55,z:-58,color:0x698da2,task:'سلّم الرسائل إلى الصناديق',stops:['صندوق البريد الأزرق','صندوق البريد الأخضر','صندوق البريد البرتقالي']}
];
export const districtLabels=Object.fromEntries(districts.map(area=>[area.id,area.title]));
export const cityRoads={vertical:[-111,-55,0,55,111],horizontal:[-87,-58,-22,0,62,87]};

export function buildDistricts(scene,{box,block,mark,locations,buildingRoof}) {
  districts.forEach((area,i)=>{
    const {x,z,color,id}=area;
    const cx=x+(x<0?8: x>0?-8:10), cz=z+(z<0?8:-8);
    locations.push({title:id,x:cx,z:cz,travel:true});
    box(scene,cx,.015,cz,12,.08,9,0xddd3b0);
    box(scene,cx,.56,cz-2.4,3.2,1.12,1.1,color);
    block(cx,cz-2.4,3.2,1.1);
    for(const dx of [-1.3,1.3]) box(scene,cx+dx,1.8,cz-2.4,.15,2.5,.16,color);
    buildingRoof(scene,cx,cz-2.4,2.99,4.4,1.8,color,'awning');
    const panel=box(scene,cx,2.12,cz-1.78,2.9,.54,.12,0xf0e2af);
    panel.userData.district=id;
    mark('districtStart',cx,cz,{life:true,area,range:2.35});
    if(area.stops) {
      const offsets=[[-7,-5],[5,-8],[7,3]];
      offsets.forEach(([dx,dz],index)=>{
        const px=cx+dx,pz=cz+dz;
        box(scene,px,.035,pz,2,.08,2,[0x78a7bb,0x8ca673,0xc69a63][index]);
        box(scene,px,1,pz-.6,1.24,1.8,.23,color);
        block(px,pz-.6,1.24,.23);
        mark('districtStop',px,pz+.25,{life:true,area,index,range:1.75});
      });
    }
    if(['harbor','beach','reserve'].includes(id)) {
      box(scene,cx,.018,cz+10,14,.08,6,0x69acc0);
      for(let j=0;j<5;j++) box(scene,cx-5+j*2.5,.074,cz+10,.95,.06,.14,0xb9d8d9);
    } else if(['farm','garden'].includes(id)) {
      for(let j=0;j<5;j++) {
        box(scene,cx-4+j*2,.03,cz+8,1.3,.08,4,0xb0865f);
        for(let k=0;k<4;k++) box(scene,cx-4+j*2,.19,cz+6.5+k*.8,.34,.35,.43,color);
      }
    } else {
      for(const side of [-1,1]) {
        const h=3.2+(i%3)*.6;
        const x=cx+side*5,z=cz-5;
        box(scene,x,h/2,z,3.4,h,2.8,color);
        buildingRoof(scene,x,z,h,3.4,2.8,color,i%2?'gable':'commercial');
        block(x,z,3.4,2.8);
        for(const dx of [-.8,.8]) box(scene,x+dx,h*.67,z+1.43,.63,1,.08,0xb9d6d4);
        box(scene,x,.65,z+1.43,.63,1.3,.09,0x56676b);
      }
    }
    for(let j=0;j<6;j++) {
      const px=cx-8+j*3.2,pz=cz+5;
      box(scene,px,.34,pz,.15,.67,.15,0x8d745b);
      block(px,pz,.18,.18);
      box(scene,px,.92,pz,.76,.79,.72,0x6f9a67);
    }
  });
}
