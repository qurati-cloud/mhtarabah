// Every changing message of the sports section. The shared text editor registers these.
export const defaults={
 score:'النقاط',best:'أفضل نتيجة',level:'المرحلة',time:'الوقت',combo:'سلسلة',locked:'أكمل المرحلة السابقة أولًا لتفتح هذه المرحلة.',
 ready:'استعد',go:'انطلق!',paused:'توقف مؤقت',resume:'متابعة',exit:'خروج',again:'إعادة',next:'المرحلة التالية',close:'إغلاق',
 win:'أحسنت!',try:'حاول مرة أخرى',record:'رقم قياسي جديد!',earned:'نقاط أضيفت إلى رصيدك',daily:'تحدي اليوم: نقاط مضاعفة',
 daily_done:'أنجزت تحدي اليوم',balance:'رصيد النقاط',stars:'النجوم',rank:'اللقب',
 rank0:'مبتدئ',rank1:'نشيط',rank2:'رياضي',rank3:'ماهر',rank4:'محترف',rank5:'بطل',rank6:'أسطورة',
 choose:'اختر',owned:'لديك',selected:'مختار',price:'السعر',poor:'اجمع نقاطًا أكثر لتفتح هذا اللون.',
 noscene:'تعذر تشغيل الرسوم ثلاثية الأبعاد على هذا الجهاز.',missing:'هذه اللعبة غير متاحة الآن.',
 outfit_classic:'الأصلي',outfit_green:'أخضر',outfit_red:'أحمر',outfit_violet:'بنفسجي',outfit_orange:'برتقالي',outfit_night:'كحلي داكن',outfit_gold:'ذهبي',
 how_football:'حرّك إصبعك على الشاشة لتركض. زر التسديد يسدد أو يقطع الكرة، وزر التمرير يمرر أو يبدّل اللاعب. املأ العدّاد لتسديدة خارقة.',
 how_shots:'اسحب من الكرة نحو المكان الذي تريده في المرمى ثم أفلت. اسحب بخط منحنٍ لتلف الكرة حول الحائط والحارس.',
 how_cars:'اسحب يمينًا ويسارًا لتوجيه السيارة. اجمع النجوم لتملأ عدّاد السرعة ثم اضغط زر الانطلاق.',
 how_horses:'وجّه حصانك، واضغط القفز قبل الحواجز، واستعمل العَدْو السريع دون أن تتعبه.',
 how_swim:'اضغط زر السباحة عندما يدخل المؤشر في المنطقة الخضراء. اغطس تحت الجذوع وانتبه للهواء.',
 how_ski:'مرّ بين الأعلام لتزيد السلسلة. اقفز عن المنحدرات واضغط زر الدوران في الهواء، وابتعد عن الأشجار.',
 how_climb:'اضغط على الممسك القريب لتتسلق. الذهبي يزيد نقاطك، والمتشقق يسقط سريعًا. ابتعد عن الصخور وعن الضباب الصاعد.',
 how_tennis:'اسحب لتحرك اللاعب نحو الكرة. حرّك إصبعك بسرعة لحظة الضربة لتوجّهها، واملأ العدّاد لضربة خارقة.',
 how_table:'حرّك المضرب نحو الكرة. حركة سريعة لحظة الضربة توجّه الكرة وتزيد سرعتها.',
 how_archery:'اضغط مطولًا لتشد القوس، واسحب لتصوّب، ثم أفلت. انتبه للريح والمسافة.',
 shoot:'تسديد',pass:'تمرير',tackle:'قطع',switch:'تبديل',boost:'انطلاق',jump:'قفز',gallop:'عَدْو سريع',stroke:'اسبح',dive:'غطس',spin:'دوران',power:'ضربة خارقة',
 goal:'هدف!',goal_them:'هدف للفريق المنافس',saved:'صدّها الحارس!',wall:'أصابت الحائط',out:'خارج المرمى',post:'أصابت القائم!',golden:'الكرة الذهبية: نقاط ثلاثية',shotsLeft:'الكرات',
 perfect:'ممتاز!',good:'جيد',miss:'فاتتك',bullseye:'في المركز!',balloon:'بالون!',arrows:'السهام',wind:'الريح',distance:'المسافة',
 place:'المركز',lap:'الدورة',finalLap:'الدورة الأخيرة!',finish:'وصلت!',crash:'انتبه!',overtake:'تجاوزت منافسًا!',gate:'بوابة',air:'الهواء',stamina:'الطاقة',nitro:'السرعة',
 height:'الارتفاع',rock:'صخرة! ابتعد',fog:'الضباب يقترب!',summit:'وصلت إلى القمة!',slip:'انزلقت!',lives:'المحاولات',
 point:'نقطة لك!',pointThem:'نقطة للمنافس',rally:'تبادل طويل!',superReady:'الضربة الخارقة جاهزة!',you:'أنت',them:'المنافس',kickoff:'ابدأ!',steal:'قطعت الكرة!',lost:'أخذ المنافس الكرة',
 m:'م',sec:'ث'
};
const page=()=>location.pathname.split('/').pop();
export const register=()=>{window.mhGameTextDefaults={...(window.mhGameTextDefaults||{}),...defaults};};
export const t=id=>window.mhGameTextValues?.[page()+':message:'+id]??defaults[id]??id;
export const num=n=>Math.round(n).toLocaleString('ar-EG');
