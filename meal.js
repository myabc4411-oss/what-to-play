'use strict';
/* 오늘 뭐 놀지 — 식단 탭 (연령별)
 * - 21개월(18~23개월)은 보호자가 정리한 「아기 간단 식단 21개월」 자료를 그대로 옮겼어요.
 * - 나머지 연령은 공식 안내(질병관리청·보건복지부 아이사랑·식약처 등)의 끼니 횟수·질감·주의점을 틀로 삼아
 *   예시 메뉴를 구성했고, 메뉴는 주마다 바뀌어요. 고칠 때는 이 파일만 고치면 돼요.
 * - 식단은 백업·기록과 무관해요(단계·다시 짜기 횟수만 이 기기에 따로 저장). */

const MEAL_SRC = {
  kdca: ['질병관리청 국가건강정보포털 · 영유아 영양', 'https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=5212'],
  ydp1: ['영등포구보건소 · 영유아기 식생활', 'https://www.ydp.go.kr/health/contents.do?key=3622&'],
  ydp2: ['영등포구보건소 · 어린이를 위한 식생활 실천지침', 'https://www.ydp.go.kr/health/contents.do?key=3623&'],
  fsk: ['식품의약품안전처 · 어린이 영양지수 교육자료', 'https://various.foodsafetykorea.go.kr/nq/ebook/child/child_practice.pdf']
};

/* ───────── 21개월: 보호자 자료 그대로 ───────── */
const MEAL21 = {
  formula: '밥 80g 안팎 + 단백질 1칸 + 채소 큐브 1~2개 (먹는 양에 맞춰 조절)',
  cube: ['당근, 애호박, 브로콜리, 양파를 잘게 다져요. 믹서기는 짧게 끊어서 써요.',
    '물을 조금 넣고 푹 익힌 뒤 식혀서 얼려요.',
    '다음엔 단호박, 시금치, 양배추로 바꿔요. 시금치는 따로 데쳐서 물기를 짜요.'],
  protein: [['다진 소고기','150g (5칸)','600g (20칸)'], ['닭안심','120g (4칸)','480g (16칸)'], ['순살 대구 (가시 확인)','90g (3칸)','360g (12칸)']],
  week: [['오트밀','소고기','닭고기'], ['달걀찜','생선','두부+소고기'], ['오트밀','닭고기','소고기'], ['달걀찜','두부+달걀','생선'],
    ['오트밀','소고기','닭고기'], ['달걀찜','두부+소고기','생선'], ['오트밀','닭고기','두부+달걀']],
  recipes: [['오트밀', '오트밀 3큰술 + 우유 100ml를 데우고 바나나를 섞어요.'],
    ['달걀찜', '달걀 1개 + 물 3큰술 + 채소 큐브를 넣고 완전히 익혀요. 밥을 조금 곁들여요.'],
    ['점심·저녁', '덮밥, 죽, 볶음밥, 리소토 중 편한 방식으로 만들어요.'],
    ['간식 (하루 1~2번)', '과일, 찐 고구마, 무가당 플레인 요거트']],
  ideas: ['소고기 채소 덮밥','닭안심 채소죽','대구살 채소 리소토','두부 달걀 볶음밥','소고기 시금치 죽','닭고기 단호박 덮밥','대구 애호박 죽','두부 소고기 덮밥'],
  keep: ['냉동: 영하 18도 이하에서 1개월 안에 써요. 만든 날짜를 적어 두세요.',
    '냉장: 익힌 채소는 2일, 익힌 고기·생선은 1일 안에 먹어요.',
    '속까지 뜨겁게 데운 뒤 식혀서 주고, 녹인 것은 다시 얼리지 않아요.'],
  care: ['소금과 설탕은 되도록 넣지 않아요.',
    '우유는 하루 400~500ml 이내예요. 요리에 쓴 것도 포함해요.',
    '땅콩, 콩, 포도, 옥수수, 사탕, 젤리 같은 알갱이 음식은 주지 않아요.',
    '과일은 작게 잘라 주세요.',
    '처음 먹는 재료는 하나씩 소량으로 먹여요.',
    '먹을 때는 옆에서 지켜봐요.']
};

/* ───────── 나머지 연령: 틀 + 메뉴 풀 ─────────
   cols: 표의 칸 이름 / pools: 칸마다 메뉴 후보(주마다 섞어서 7일을 채워요) / snack: 간식 후보 */
const INFANT_CARE = ['꿀은 12개월이 지나기 전에는 익힌 것이나 꿀이 든 음식도 주지 않아요.',
  '소금·설탕·간장 같은 양념은 넣지 않아요.',
  '생우유는 12개월 이후부터 먹여요. 그전에는 모유나 분유가 주 영양이에요.',
  '새 재료는 3~5일 간격으로 한 가지씩, 소량으로 시작해요.',
  '알레르기 가족력이 있거나 습진이 심하면 땅콩·달걀 같은 재료는 소아청소년과와 먼저 상의해요.',
  '식사 때는 앉혀서 먹이고 곁에서 지켜봐요. 딱딱한 통견과류, 통포도 같은 알갱이 음식은 피해요.'];
const TODDLER_CARE = ['소금·설탕은 되도록 적게 넣고, 과자·음료·사탕은 줄여요.',
  '통견과류, 사탕, 젤리, 포도·방울토마토 통째, 떡처럼 딱딱하거나 쫀득한 음식은 질식 위험이 있어 작게 자르거나 피해요.',
  '먹을 때는 앉혀서 어른이 곁에서 지켜봐요.',
  '새로운 음식은 소량부터, 거부해도 억지로 먹이지 말고 다른 날 다시 내밀어요.'];
const CHILD_CARE = ['아침을 꼭 먹어요. 곡류에 우유·과일·채소를 곁들이면 좋아요.',
  '우유나 유제품은 하루 2회(컵) 이상 챙겨요.',
  '과자, 음료수, 패스트푸드는 적게, 간식은 영양이 있는 것으로 골라요.',
  '식품 알레르기가 있으면 구입 전에 원재료와 알레르기 표시를 꼭 확인해요.'];

const MEALS = {
  m0: {title:'0~5개월', none:true,
    facts:[['먹는 것','모유 또는 조제유가 영양의 전부예요'],['이유식','보통 5~6개월경 시작을 권장해요. 시기는 소아청소년과와 상의해요']],
    tips:['이 시기에는 메뉴를 짜지 않아요. 모유나 조제유만으로 필요한 영양을 채워요.','이유식을 시작할 때쯤 6~11개월을 눌러 단계별 메뉴를 확인해요.'],
    care:['꿀, 주스 등 다른 음식·음료는 소아청소년과가 안내하기 전에는 주지 않아요.'], src:['kdca','ydp1']},

  m6: {title:'6~11개월', stages:[
    {id:'early', label:'초기 (5~6개월)', cols:['이유식'], ladder:true,
      facts:[['횟수·양','하루 1회, 30~80g (1~2숟가락부터)'],['모유·분유','하루 800~1,000ml, 4~6회'],['형태','묽고 부드러운 쌀미음부터']],
      ladderRows:[['처음 3~5일','쌀미음 (한 가지만)'],['그다음 3~5일','소고기 미음 (소고기 안심·우둔살을 곱게)'],['이어서','애호박, 감자, 고구마, 단호박 중 한 가지씩 추가'],['이후','브로콜리, 당근 등 채소를 하나씩 늘려요']],
      tips:['6개월 이후에는 체내 철분 저장량이 줄어서 소고기를 일찍 시작하면 좋아요.','새 재료는 먹은 뒤 반응(발진, 설사, 구토)을 살피고 다음 재료로 넘어가요.'],
      snack:null},
    {id:'mid', label:'중기 (7~8개월)', cols:['오전','오후'],
      facts:[['횟수·양','하루 2회, 1회 70~100g'],['모유·분유','하루 700~800ml, 3~5회'],['간식','하루 1회'],['형태','푹 퍼진 죽, 으깬 정도의 질감']],
      pools:[['소고기 애호박죽','닭고기 단호박죽','흰살생선 감자죽','두부 당근죽','소고기 브로콜리죽','닭고기 양배추죽','소고기 고구마죽','흰살생선 애호박죽'],
             ['소고기 감자죽','닭고기 브로콜리죽','두부 단호박죽','소고기 당근죽','흰살생선 단호박죽','닭고기 애호박죽','소고기 양배추죽','두부 감자죽']],
      snack:['으깬 바나나','익힌 사과 으깬 것','찐 고구마 으깬 것','익힌 배 간 것'],
      tips:['소고기·닭고기·흰살생선·두부를 번갈아 넣어 단백질을 다양하게 해요.','아직은 모유·분유가 주 영양원이라 식사는 식습관을 배우는 연습이에요.']},
    {id:'late', label:'후기 (9~11개월)', cols:['아침','점심','저녁'],
      facts:[['횟수·양','하루 3회, 1회 100~150g'],['모유·분유','하루 600~800ml, 2~3회'],['간식','하루 1회'],['형태','무른밥·진밥, 잇몸으로 으깰 수 있는 크기']],
      pools:[['소고기 채소 진밥','달걀 채소 무른밥','닭고기 브로콜리 진밥','두부 채소 무른밥','흰살생선 애호박 진밥','소고기 단호박 무른밥','닭고기 당근 진밥','두부 달걀 진밥'],
             ['소고기 감자 진밥','닭고기 단호박 진밥','흰살생선 브로콜리 진밥','두부 소고기 무른밥','소고기 양배추 진밥','닭고기 애호박 무른밥','연두부 채소 비빔 무른밥','소고기 당근 진밥'],
             ['닭고기 채소 진밥','소고기 두부 무른밥','흰살생선 당근 진밥','달걀 애호박 무른밥','소고기 브로콜리 진밥','두부 단호박 무른밥','닭고기 감자 진밥','흰살생선 양배추 진밥']],
      snack:['무가당 플레인 요거트','바나나 (작게)','찐 고구마 (작게 으깨서)','잘 익힌 배·사과 (잘게)'],
      tips:['핑거푸드(부드럽게 찐 채소 스틱 등)를 조금씩 시작해 손과 입의 협응을 길러요.','재료는 0.5cm 안팎으로 잘게 다져 잇몸으로 충분히 씹을 수 있게 해요.']}
    ], care:INFANT_CARE, src:['kdca','ydp1']},

  m12: {title:'12~17개월', cols:['아침','점심','저녁'],
    facts:[['횟수·양','하루 3회, 1회 120~180g'],['모유·분유','하루 400~600ml, 2~3회'],['간식','하루 2회'],['형태','진밥·무른밥, 작게 다진 반찬']],
    pools:[['소고기 채소 진밥','달걀찜+진밥','닭고기 브로콜리죽','두부 채소 진밥','오트밀+바나나','단호박 소고기 진밥','흰살생선 애호박 진밥','고구마 달걀 으깬 것+플레인 요거트'],
           ['소고기 채소 덮밥','닭고기 채소 볶음밥 (싱겁게)','흰살생선 조림+무른밥','두부 달걀 덮밥','소고기 미역국+밥','닭안심 채소죽','연두부 채소 비빔밥 (작게)','감자 소고기 조림+밥'],
           ['닭고기 단호박 진밥','소고기 두부 무른밥','대구살 채소 리소토 (싱겁게)','달걀 채소 볶음밥','닭고기 채소 수프+밥','소고기 시금치 죽','두부 양배추 부침 (작게)+밥','맑은 소고기 무국+밥']],
    snack:['바나나','찐 고구마','무가당 플레인 요거트','찐 단호박','잘 익힌 배 (잘게)','두부 부침 (작게)'],
    tips:['완료기에는 컵과 숟가락으로 스스로 먹는 연습을 하고, 가족과 함께 앉아 먹는 습관을 만들어요.','만든 식사는 한 번에 여러 끼니를 소분해 냉동해 두면 편해요.'],
    care:['소금·설탕·간장 같은 양념은 넣지 않거나 아주 싱겁게 해요.','돌이 지나면 생우유를 먹일 수 있어요. 우유는 양을 정해서 주고, 밥 대신 우유로 배를 채우지 않게 해요.','새 재료는 한 가지씩, 소량으로 시작해요.','딱딱한 통견과류, 통포도, 방울토마토 통째 같은 알갱이 음식은 주지 않아요.','식사 때는 앉혀서 먹이고 곁에서 지켜봐요.'], src:['kdca','ydp1']},

  y2: {title:'2세', cols:['아침','점심','저녁'],
    facts:[['끼니','하루 세끼 + 간식 2~3번'],['반찬','단백질 반찬 한 가지 이상, 채소 반찬 두 가지 정도'],['형태','밥·국·반찬을 작게 썰어서']],
    pools:[['오트밀+우유+바나나','달걀찜+밥+채소','소고기 야채죽','단호박 수프+식빵 (작게)','닭고기 채소 주먹밥','달걀말이+밥+과일','두부 채소 부침+밥','고구마+플레인 요거트+과일'],
           ['소고기 채소 볶음밥+미역국','닭안심 채소 덮밥','생선구이 (가시 확인)+밥+채소','두부 조림+밥+시금치 나물','소고기 무국+밥+애호박볶음','닭고기 야채 순한 카레+밥','잔치국수 (싱겁게)+달걀지단','소고기 나물 비빔밥'],
           ['소고기 감자 조림+밥+채소','닭가슴살 완자+밥+국','대구전+밥+맑은 국','달걀 채소 볶음밥+국','두부 소고기 완자+밥+나물','닭고기 채소 수프+밥','소고기 야채 주먹밥+싱거운 된장국','생선 살 채소 조림+밥']],
    snack:['과일 (작게)','찐 고구마','무가당 플레인 요거트','우유','삶은 달걀','두부 부침','찐 단호박'],
    tips:['반찬에는 고기·생선·두부·달걀 같은 단백질을 한 가지 이상 넣어요.','간식은 시간을 정해 두고 하루 2~3번만 줘요.','채소는 큐브로 얼려 두었다가 죽·볶음밥·달걀찜에 넣으면 매끼 편해요.'],
    care:TODDLER_CARE, src:['kdca','ydp1']},

  y3: {title:'3~4세', cols:['아침','점심','저녁'],
    facts:[['끼니','하루 세끼 + 간식 1~2번'],['기준','3~5세 하루 에너지 기준 약 1,400kcal'],['형태','어른 음식과 비슷하게, 싱겁게 작게 썰어서']],
    pools:[['달걀 토스트+우유','오트밀+과일+우유','소고기 야채죽','채소 달걀말이+밥+과일','치즈 채소 주먹밥','고구마+플레인 요거트','무가당 시리얼+우유+바나나','두부 스크램블+밥'],
           ['불고기 덮밥','닭고기 채소 볶음밥+국','생선구이+밥+나물','채소 달걀 비빔밥','소고기 미역국+밥+반찬','순한 카레라이스','잔치국수 (싱겁게)+달걀','닭안심 채소 볶음+밥'],
           ['소고기 무국+밥+나물','닭고기 완자 조림+밥','대구전+밥+국','두부 조림+밥+시금치 나물','돼지고기 채소 볶음+밥','달걀 채소 오므라이스','김밥 (작게 썰어서)+국','생선 살 채소 조림+밥']],
    snack:['과일','우유','플레인 요거트','찐 고구마·감자','삶은 달걀','주먹밥 (작게)','치즈 (조금)'],
    tips:['편식이 있어도 억지로 먹이지 말고, 같은 재료를 모양·조리법을 바꿔 다시 내밀어 봐요.','아이와 함께 채소를 씻거나 섞게 하면 먹을 확률이 높아져요.'],
    care:TODDLER_CARE, src:['kdca','ydp2']},

  y5: {title:'5~6세', cols:['아침','점심','저녁'],
    facts:[['끼니','하루 세끼 + 간식 1~2번'],['기준','3~5세 하루 에너지 기준 약 1,400kcal'],['형태','어른 음식에 가깝게, 간은 싱겁게']],
    pools:[['달걀 샌드위치+우유','주먹밥+달걀국','무가당 시리얼+우유+과일','치즈 토스트+과일','채소 달걀 볶음밥','군고구마+우유','오트밀+바나나+우유','두부 채소 부침+밥'],
           ['불고기 비빔밥','김밥+국','닭고기 채소 카레라이스','잔치국수+달걀지단','생선구이+밥+반찬','소고기 채소 볶음밥','순두부찌개 (순한맛)+밥','닭가슴살 샐러드+밥'],
           ['소고기 미역국+밥+반찬','닭고기 조림+밥+나물','대구전+밥+국','두부 조림+밥+계란말이','제육 (순한맛)+밥+쌈채소','채소 달걀 오므라이스','잡채밥 (채소 많이)','생선 채소 조림+밥']],
    snack:['과일','우유','플레인 요거트','삶은 달걀','군고구마·옥수수','주먹밥','치즈'],
    tips:['식사 예절을 함께 연습해요. 정해진 자리에 앉아 어른과 같이 먹어요.','입학 전에 아침 먹는 습관을 만들어 두면 좋아요.'],
    care:TODDLER_CARE.slice(0,2).concat(CHILD_CARE.slice(1)), src:['ydp2','fsk']},

  y7: {title:'7~9세', cols:['아침','점심','저녁'],
    facts:[['끼니','아침·점심·저녁 + 간식 1~2번'],['우유·유제품','하루 2컵 이상'],['핵심','아침을 거르지 않고, 채소를 매일']],
    pools:[['달걀 토스트+우유+과일','시리얼+우유+바나나','주먹밥+달걀국','샌드위치 (달걀·채소)+우유','군고구마+플레인 요거트+과일','채소 달걀 볶음밥','오트밀+과일+우유','밥+달걀말이+국'],
           ['소고기 비빔밥','닭고기 카레라이스','김밥+어묵국 (싱겁게)','잔치국수+달걀','돈가스 (오븐)+밥+샐러드','닭갈비 덮밥 (순한맛)','생선구이+밥+반찬','잡채밥'],
           ['불고기+밥+국+쌈채소','닭볶음탕 (순한맛)+밥','고등어구이+밥+나물','두부 김치찌개 (싱겁게)+밥','소고기 미역국+밥+반찬','제육볶음+밥+샐러드','달걀찜+밥+채소 반찬 두 가지','파스타 (채소·고기)+샐러드']],
    snack:['과일','우유','플레인 요거트','삶은 달걀','군고구마','치즈','견과류 (소량)'],
    tips:['과자·음료수·패스트푸드는 적게, 간식은 영양이 있는 것으로 골라요.','주 몇 번은 생선을, 채소는 두 가지 이상 올려요.'],
    care:CHILD_CARE, src:['ydp2','fsk']},

  y10: {title:'10~12세', cols:['아침','점심','저녁'],
    facts:[['끼니','아침·점심·저녁 + 간식 1~2번'],['우유·유제품','하루 2컵 이상'],['핵심','성장기라 끼니를 거르지 않고 골고루']],
    pools:[['샌드위치+우유+과일','달걀 토스트+요거트','시리얼+우유+바나나','주먹밥+달걀국','군고구마+우유+삶은 달걀','오트밀+과일+견과류','채소 달걀 볶음밥','밥+계란말이+국'],
           ['제육 덮밥','소고기 비빔밥','치킨 샐러드 샌드위치','잔치국수+주먹밥','돈가스 (오븐)+밥+샐러드','닭갈비 덮밥','참치 채소 김밥','잡채밥'],
           ['불고기+밥+국+쌈채소','닭볶음탕+밥','고등어구이+밥+나물','순두부찌개+밥+달걀말이','소고기 미역국+밥+반찬','제육볶음+밥+샐러드','연어 구이+밥+채소','파스타+샐러드+과일']],
    snack:['과일','우유','플레인 요거트','삶은 달걀','군고구마','치즈','견과류'],
    tips:['식욕이 날마다 달라도 일주일 단위로 골고루 먹으면 돼요.','아이가 직접 메뉴를 고르게 하면 잘 먹어요.'],
    care:CHILD_CARE, src:['ydp2','fsk']}
};

/* ───────── 이 기기에 저장하는 값 (단계 선택, 다시 짜기 횟수) ───────── */
const MEAL_KEY = 'nori_meal';
let mealPref = (() => {
  try {
    const j = JSON.parse(localStorage.getItem(MEAL_KEY) || '{}') || {};
    return {n: Number.isInteger(j.n) && j.n >= 0 && j.n < 1e6 ? j.n : 0, stage: ['early','mid','late'].includes(j.stage) ? j.stage : ''};
  } catch(e) { return {n:0, stage:''}; }
})();
function saveMealPref(){ try { localStorage.setItem(MEAL_KEY, JSON.stringify(mealPref)); } catch(e) {} }
const mealOpen = {today:true, week:true};      // 접고 펼친 상태 (화면을 다시 그려도 유지)

function seeded(seed){
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function weekRows(pools, seed){                 // 칸마다 후보를 섞어 7일을 채워요 (같은 주에는 항상 같은 결과)
  const cols = pools.map((p, c) => {
    const r = seeded(seed + '|' + c), a = p.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  });
  return Array.from({length:7}, (_, d) => cols.map(a => a[d % a.length]));
}
function mealStageFor(){
  if (mealPref.stage) return mealPref.stage;
  const mo = state.birth ? monthsFrom(state.birth) : null;
  return mo !== null ? (mo <= 6 ? 'early' : mo <= 8 ? 'mid' : 'late') : 'mid';
}

/* ───────── 화면 ───────── */
const ul = a => '<ul>' + a.map(t => `<li>${t}</li>`).join('') + '</ul>';
const sec = (id, title, body, dflt) =>
  `<details class="panel fold" data-fold="${id}"${(id in mealOpen ? mealOpen[id] : dflt) ? ' open' : ''}><summary><h3>${title}</h3></summary>${body}</details>`;
const factsHtml = f => '<dl class="facts">' + f.map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>';
const srcHtml = ids => '<section class="panel src"><h3>참고 자료</h3><ul>' + ids.map(k => `<li><a href="${MEAL_SRC[k][1]}" target="_blank" rel="noopener">${MEAL_SRC[k][0]}</a></li>`).join('') +
  '</ul><p class="small">끼니 횟수와 양은 보건복지부 아이사랑 단계별 안내를 정리한 자료 기준이고, 메뉴는 이를 바탕으로 구성한 예시예요. 아이의 식욕·성장·알레르기에 맞게 조절하고, 걱정되면 소아청소년과나 영양 상담을 받아 보세요. 의료 조언이 아니에요.</p></section>';

function weekTable(cols, rows, idx){
  return `<div class="meal-week" role="table" aria-label="일주일 식단" style="--n:${cols.length}">` +
    '<div class="mw-row mw-head" role="row"><span role="columnheader">요일</span>' + cols.map(n => `<span role="columnheader">${n}</span>`).join('') + '</div>' +
    rows.map((r,i) => `<div class="mw-row${i === idx ? ' now' : ''}" role="row"><span role="rowheader">${DAY_NAMES[i]}</span>${r.map(x => `<span role="cell">${x}</span>`).join('')}</div>`).join('') + '</div>';
}
const todayBox = (cols, row) => `<div class="meal-today" style="--n:${cols.length}">${cols.map((n,i) => `<div><span>${n}</span><strong>${row[i]}</strong></div>`).join('')}</div>`;

function viewMeal21(){
  const idx = (new Date().getDay() + 6) % 7, M = MEAL21, cols = ['아침','점심','저녁'];
  return `<section class="panel"><h2>🍚 21개월 간단 식단</h2><p class="meal-formula">${M.formula}</p>
      <p class="small" style="margin-top:8px">보호자가 정리한 자료예요. 미리 만들어 얼려 두고 조합해서 주는 방식이고, 아이가 먹는 양과 상태에 맞춰 조절해요.</p></section>` +
    sec('today', '오늘의 식단 (' + DAY_NAMES[idx] + '요일)', todayBox(cols, M.week[idx]), true) +
    sec('week', '일주일 식단', weekTable(cols, M.week, idx) + '<p class="small" style="margin-top:8px">매주 반복해요. 오늘 요일이 강조돼요.</p>', true) +
    sec('ideas', '점심·저녁 메뉴 아이디어 (바꿔 먹기)', ul(M.ideas), false) +
    sec('cube', '1. 채소 큐브 만들어 두기', `<p class="small">채소 큐브 (1개 약 2큰술)</p><ol>${M.cube.map(t => `<li>${t}</li>`).join('')}</ol>`, false) +
    sec('prot', '2. 단백질 큐브 만들어 두기', `<p class="small" style="margin-bottom:8px">1칸 약 30g, 익혀서 잘게</p><table class="mtable"><thead><tr><th>단백질 재료</th><th>1주</th><th>4주</th></tr></thead><tbody>${M.protein.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table><p class="small" style="margin-top:8px">두부와 달걀은 그때그때 사용해요.</p>`, false) +
    sec('recipe', '3. 메뉴 만드는 법', `<div class="meal-recipes">${M.recipes.map(r => `<p><b>${r[0]}</b><br>${r[1]}</p>`).join('')}</div>`, false) +
    sec('keep', '4. 보관', ul(M.keep), false) +
    sec('care', '⚠️ 주의할 점', ul(M.care), true) +
    '<p class="small" style="margin-top:12px">보호자가 정리한 자료를 옮긴 것이며 의료 조언이 아니에요. 알레르기가 걱정되거나 이유식·영양이 고민되면 소아청소년과나 영양 상담을 받아 보세요.</p>';
}

function viewMeal(){
  const band = state.band;
  if (band === 'm18') return viewMeal21();
  const B = MEALS[band], idx = (new Date().getDay() + 6) % 7;
  let S = B, stageChips = '';
  if (B.stages) {
    const sid = mealStageFor(), cur = B.stages.find(s => s.id === sid) || B.stages[1];
    S = Object.assign({}, B, cur);
    stageChips = '<div class="chips" style="margin-top:10px">' + B.stages.map(s => `<button type="button" class="chip" data-act="ml-stage" data-val="${s.id}" aria-pressed="${s.id === cur.id}">${s.label}</button>`).join('') + '</div>';
  }
  let html = `<section class="panel"><h2>🍚 ${B.title} 식단</h2>${stageChips}${factsHtml(S.facts)}</section>`;
  if (B.none) return html + sec('tips', '이 시기에는', ul(B.tips), true) + sec('care', '⚠️ 주의할 점', ul(B.care), true) + srcHtml(B.src);
  if (S.ladder) {
    html += sec('ladder', '새 재료 늘려 가는 순서 (예시)', `<table class="mtable"><tbody>${S.ladderRows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</tbody></table><p class="small" style="margin-top:8px">초기에는 매일 같은 메뉴여도 괜찮아요. 새 재료는 3~5일 간격으로 한 가지씩 늘려요.</p>`, true);
  } else {
    const monday = mondayOf(ymd()), rows = weekRows(S.pools, [band, S.id || '', monday, mealPref.n].join('|'));
    const sn = S.snack ? S.snack.map((_, i) => S.snack[(idx * 2 + i) % S.snack.length]).slice(0, 2) : null;
    html += sec('today', '오늘의 식단 (' + DAY_NAMES[idx] + '요일)', todayBox(S.cols, rows[idx]) + (sn ? `<p class="small" style="margin-top:10px">간식 아이디어: ${sn.join(', ')}</p>` : ''), true);
    html += sec('week', '이번 주 식단', weekTable(S.cols, rows, idx) +
      '<div style="margin-top:10px"><button type="button" class="btn ghost block" data-act="ml-reroll">🎲 이번 주 메뉴 다시 짜기</button></div>' +
      '<p class="small" style="margin-top:8px">주마다 메뉴가 바뀌어요. 오늘 요일이 강조돼요.</p>', true);
    if (S.snack) html += sec('snack', '간식 아이디어', ul(S.snack), false);
  }
  return html + sec('tips', '이렇게 하면 편해요', ul(S.tips), false) + sec('care', '⚠️ 주의할 점', ul(B.care), true) + srcHtml(B.src);
}

function mealAction(act, el){
  if (act === 'reroll') { mealPref.n++; saveMealPref(); toast('이번 주 메뉴를 새로 짰어요'); }
  else if (act === 'stage') { mealPref.stage = el.dataset.val; saveMealPref(); }
  render();
}

document.addEventListener('toggle', e => {
  const f = e.target;
  if (f && f.dataset && f.dataset.fold) mealOpen[f.dataset.fold] = f.open;
}, true);
