// Готовые программы в формате workout-v1. Их же видно в приложении через «Править текстом».
const PROGRAMS=(()=>{
  const x=(name,dbId,restSec,sets,o={})=>({name,dbId,restSec,sets,...o});
  // подходы, повторы от и до, вес подбирается; w: сколько прибавлять
  const g=(name,id,rest,n,a,b,w,o={})=>x(name,id,rest,[{count:n,reps:a,repsTo:b,weight:null,rpe:7}],{progression:{addWeight:w},...o});
  const r=(name,id,rest,n,a,max,o={})=>x(name,id,rest,[{count:n,reps:a}],{progression:{addReps:1,maxReps:max},...o});
  const t=(name,id,rest,n,sec,max,o={})=>x(name,id,rest,[{count:n,sec}],{progression:{addSec:5,maxSec:max},...o});
  const st=(name,id,n=2,sec=30,o={})=>x(name,id,10,[{count:n,sec}],o);
  const pick='Выбирай вес, с которым в запасе остаётся около 3 повторов. Дошёл до верхней границы во всех подходах: в следующий раз приложение прибавит вес';
  return [
  {id:'base-m',about:'Зал, три тренировки по кругу: присед, жим, тяги. Веса подбираешь сам, дальше приложение прибавляет.',data:{
    format:'workout-v1',name:'База для парня',weeks:1,repeat:true,weekNotes:[pick],days:[
    {name:'Тренировка А',focus:'Присед и жим',exercises:[
      g('Присед со штангой на спине','Barbell_Squat',150,3,6,10,2.5,{warmup:true,notes:'Сомневаешься в технике: начни с гоблет-приседа',alternatives:['Goblet_Squat','Leg_Press']}),
      g('Жим штанги лёжа','Barbell_Bench_Press_-_Medium_Grip',120,3,6,10,2.5,{warmup:true,alternatives:['Dumbbell_Bench_Press','Machine_Bench_Press']}),
      g('Горизонтальная тяга блока','Seated_Cable_Rows',90,3,8,12,2.5),
      g('Махи гантелями в стороны','Side_Lateral_Raise',60,2,12,15,1),
      t('Планка на предплечьях','Plank',60,3,30,90)]},
    {name:'Тренировка Б',focus:'Тяги и плечи',exercises:[
      g('Румынская тяга со штангой','Romanian_Deadlift',150,3,8,10,2.5,{warmup:true,alternatives:['Stiff-Legged_Dumbbell_Deadlift']}),
      g('Тяга верхнего блока','Wide-Grip_Lat_Pulldown',90,3,8,12,2.5,{alternatives:['Pullups','Band_Assisted_Pull-Up']}),
      g('Жим гантелей сидя','Dumbbell_Shoulder_Press',90,3,8,12,1),
      g('Сгибание ног лёжа','Lying_Leg_Curls',75,2,10,15,2.5),
      g('Подъём гантелей на бицепс','Dumbbell_Bicep_Curl',60,2,10,15,1,{superset:'1'}),
      g('Разгибание рук с канатом','Triceps_Pushdown_-_Rope_Attachment',60,2,10,15,2.5,{superset:'1'})]},
    {name:'Тренировка В',focus:'Всё тело',exercises:[
      g('Жим ногами','Leg_Press',120,3,10,12,5,{warmup:true}),
      g('Жим гантелей на наклонной скамье','Incline_Dumbbell_Press',90,3,8,12,1),
      g('Тяга гантели одной рукой','One-Arm_Dumbbell_Row',75,3,8,12,1,{side:true}),
      g('Тяга каната к лицу','Face_Pull',60,2,12,15,2.5),
      r('Подъём ног в висе','Hanging_Leg_Raise',60,3,8,15,{alternatives:['Knee_Hip_Raise_On_Parallel_Bars','Reverse_Crunch']})]}
    ]}},
  {id:'base-f',about:'Зал, три тренировки по кругу. Больше работы на ягодицы и ноги, спина, плечи и кор тоже на месте.',data:{
    format:'workout-v1',name:'База для девушки',weeks:1,repeat:true,weekNotes:[pick],days:[
    {name:'Тренировка А',focus:'Ягодицы и спина',exercises:[
      g('Ягодичный мост со штангой','Barbell_Hip_Thrust',120,3,8,12,2.5,{warmup:true,notes:'Плечи на скамье, вверху пауза 1 с, поясницу не прогибай',alternatives:['Barbell_Glute_Bridge','Butt_Lift_Bridge']}),
      g('Тяга верхнего блока','Wide-Grip_Lat_Pulldown',90,3,8,12,2.5),
      g('Выпады назад с гантелями','Dumbbell_Rear_Lunge',75,3,8,12,1,{side:true}),
      g('Горизонтальная тяга блока','Seated_Cable_Rows',90,2,10,12,2.5),
      g('Разведение ног в тренажёре','Thigh_Abductor',60,2,15,20,2.5),
      r('Мёртвый жук','Dead_Bug',45,3,8,15,{side:true})]},
    {name:'Тренировка Б',focus:'Ноги и плечи',exercises:[
      g('Гоблет-присед','Goblet_Squat',105,3,8,12,2,{notes:'Подойдёт гиря или гантель у груди',alternatives:['Leg_Press','Smith_Machine_Squat']}),
      g('Румынская тяга с гантелями','Stiff-Legged_Dumbbell_Deadlift',105,3,8,12,1),
      g('Жим гантелей сидя','Dumbbell_Shoulder_Press',90,3,8,12,1),
      g('Сгибание ног лёжа','Lying_Leg_Curls',75,3,10,15,2.5),
      g('Махи гантелями в стороны','Side_Lateral_Raise',60,2,12,15,1),
      t('Планка на предплечьях','Plank',60,3,25,90)]},
    {name:'Тренировка В',focus:'Всё тело',exercises:[
      g('Жим ногами','Leg_Press',120,3,10,12,5,{warmup:true}),
      g('Жим гантелей лёжа','Dumbbell_Bench_Press',90,3,8,12,1),
      g('Тяга гантели одной рукой','One-Arm_Dumbbell_Row',75,3,8,12,1,{side:true}),
      r('Ягодичный мост на одной ноге','Single_Leg_Glute_Bridge',45,3,10,20,{side:true}),
      t('Боковая планка','Side_Bridge',45,2,20,60,{side:true})]}
    ]}},
  {id:'home-base',about:'Только коврик и свой вес, без оборудования. Растут повторы и время.',data:{
    format:'workout-v1',name:'Домашняя',weeks:1,repeat:true,weekNotes:['Оставляй в запасе 2–3 повтора. Отжимания с пола тяжёлые: замени на отжимания от стола или дивана'],days:[
    {name:'Тренировка А',focus:'Ноги и жим',exercises:[
      r('Приседания','Bodyweight_Squat',60,3,12,30),
      r('Отжимания','Pushups',75,3,6,25,{alternatives:['Incline_Push-Up']}),
      r('Ягодичный мост','Butt_Lift_Bridge',45,3,12,30),
      r('Супермен','Superman',45,3,10,20),
      t('Планка на предплечьях','Plank',45,3,25,90)]},
    {name:'Тренировка Б',focus:'Баланс и кор',exercises:[
      r('Выпады в ходьбе','Bodyweight_Walking_Lunge',60,3,8,20,{side:true,notes:'Мало места: шагай назад и возвращайся'}),
      r('Отжимания от возвышения','Incline_Push-Up',60,3,8,25,{notes:'Стол, диван или подоконник. Проверь, что опора не скользит'}),
      r('Ягодичный мост на одной ноге','Single_Leg_Glute_Bridge',45,3,8,20,{side:true}),
      r('Обратные скручивания','Reverse_Crunch',45,3,10,25),
      t('Боковая планка','Side_Bridge',45,2,20,60,{side:true})]},
    {name:'Тренировка В',focus:'Выносливость',exercises:[
      t('Прыжки «звёздочка»','Jumping_Jacks',30,3,30,60,{notes:'Нужно тихо: шагай в сторону вместо прыжка'}),
      r('Приседания','Bodyweight_Squat',45,3,15,30),
      t('Скалолаз','Mountain_Climbers',45,3,20,45),
      r('Отжимания','Pushups',60,3,6,25,{alternatives:['Incline_Push-Up']}),
      r('Мёртвый жук','Dead_Bug',45,3,8,15,{side:true})]}
    ]}},
  {id:'stretch',about:'Спокойная растяжка с таймером: полная и короткая после тренировки. Нужен коврик.',data:{
    format:'workout-v1',name:'Растяжка',weeks:1,repeat:true,weekNotes:['Тянись на разогретые мышцы до лёгкого натяжения, не до боли. Без рывков, дыши ровно'],days:[
    {name:'Растяжка А',focus:'Всё тело',exercises:[
      st('Наклон головы в сторону','Side_Neck_Stretch',1,20),
      st('Рука поперёк груди','Shoulder_Stretch',1),
      st('Подъём палки широким хватом','Chest_And_Front_Of_Shoulder_Stretch'),
      st('Боковой наклон стоя','Standing_Lateral_Stretch',1),
      st('Растяжка икр у стены','Calf_Stretch_Hands_Against_Wall',1),
      st('Растяжка сгибателей бедра на колене','Kneeling_Hip_Flexor'),
      st('Кошка','Cat_Stretch',2,20),
      st('Растяжка задней поверхности бедра лёжа','90_90_Hamstring'),
      st('Растяжка ягодиц лёжа, «четвёрка»','Ankle_On_The_Knee'),
      st('Скрутка лёжа','Knee_Across_The_Body',1),
      st('Поза ребёнка','Childs_Pose',1,60)]},
    {name:'Растяжка Б',focus:'Короткая, после тренировки',exercises:[
      st('Подъём палки широким хватом','Chest_And_Front_Of_Shoulder_Stretch',1),
      st('Растяжка сгибателей бедра на колене','Kneeling_Hip_Flexor',1),
      st('Растяжка квадрицепса на четвереньках','All_Fours_Quad_Stretch',1),
      st('Растяжка задней поверхности бедра лёжа','90_90_Hamstring',1),
      st('Растяжка ягодиц лёжа, «четвёрка»','Ankle_On_The_Knee',1),
      st('Поза ребёнка','Childs_Pose',1,45)]}
    ]}}
  ];
})();
