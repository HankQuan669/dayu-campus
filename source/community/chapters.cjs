// 章节只索引公开文选，按 memoir.json 的原顺序阅读。每条恰好属于一章。
module.exports=[
 ['room','一间教室','cough serial green-room sleep draw-video door curtains sound chalk math recitation front screen desk sleep-math cake teacher-snack novel group cake-reply doorway physics-light walk-past math-three goal'],
 ['voices','听见老师说','oxalic heavens slow papers qipao tone stand marks basics not-yet turn invigilate chem fourth horses dialect film our-song five-min excuse skip preface follow moons shoes moles answer stop-here math-help geo history'],
 ['wind','楼上看晚霞','south-moon evergreen flower snow river wind bookmark snowman silk-tree birds shade-road snow-rush cicadas snow-fell snow-day first-snow bikes west-window sun-tree rows corners under-trees nice-trees glitter top-floor lize-five riverside winter-rain blossoms overlook winter-sky quietest by-myself endless-summer'],
 ['food','去吃点什么','orange shop dinner snacks oil-cake rice-skin rice-rolls surprise homesick scallion river-walk pe-snack burger early treat hurry snacks-away miguo chili tangpi sauce summer-ice beef noodles south bike-home fireworks'],
 ['field','下楼上操场','coin running rain pledge cheer werewolf wish shout sing day100 field-nap first-pick ball-friends exercise ankle fist spark sat anniversary stage'],
 ['friends','和你坐一起','visit photo passing corridor late thirteen comfort loud parents laughing balcony jokes half-year years before-evening lasting outside pass-meiguo seatmate before-class future bridge'],
 ['exam','最后一场考试','luck carton motto nap essay try found after-exam friends sleepless again dorm-tree order repeat run eighteen question graduating evening-photo report'],
 ['later','离开以后','summer three-years laugh camera-shy no-way university grown adu quiet guilin reply read break vet capture rollcall what photo-return freshman goodbye in-dreams']
].map(([id,title,keys])=>({id,title,keys:keys.split(' ')}))
