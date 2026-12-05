'use strict';
/* 오늘 뭐 놀지 — 식단 탭 (연령별)
 * - 장보기·얼리기·냉장고 찾기·제외 재료·메뉴 평가·새 재료 기록·균형 체크·외출·가족 식사 기능이 들어 있어요.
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
  snack: ['과일','찐 고구마','무가당 플레인 요거트'],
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

/* ───────── 재료 사전 ─────────
   메뉴 글자에서 재료를 찾아 장보기·얼리기·냉장고·균형 체크가 같은 데이터를 쓰게 해요.
   [표시 이름, 장보기 칸, 식품군, 찾을 말들, 옵션] — 옵션 keep: 찾은 말을 지우지 않음, noex: 제외 재료 목록에서 뺌 */
const SHOP_CATS = ['정육·생선', '달걀·두부·유제품', '채소', '과일', '곡류·기타'];
const GROUPS = ['곡류', '단백질', '채소', '과일', '유제품'];
const ING = [
  ['소고기', SHOP_CATS[0], '단백질', ['소고기', '불고기']],
  ['돼지고기', SHOP_CATS[0], '단백질', ['돼지고기', '제육', '돈가스']],
  ['닭고기', SHOP_CATS[0], '단백질', ['닭고기', '닭안심', '닭가슴살', '닭갈비', '닭볶음탕', '치킨']],
  ['생선', SHOP_CATS[0], '단백질', ['생선', '대구', '고등어', '연어']],
  ['참치', SHOP_CATS[0], '단백질', ['참치']],
  ['달걀', SHOP_CATS[1], '단백질', ['달걀', '계란', '오므라이스'], {keep:true}],
  ['두부', SHOP_CATS[1], '단백질', ['두부']],
  ['우유', SHOP_CATS[1], '유제품', ['우유']],
  ['요거트', SHOP_CATS[1], '유제품', ['요거트']],
  ['치즈', SHOP_CATS[1], '유제품', ['치즈']],
  ['시금치', SHOP_CATS[2], '채소', ['시금치 나물', '시금치']],
  ['나물용 채소', SHOP_CATS[2], '채소', ['나물'], {noex:true}],
  ['당근', SHOP_CATS[2], '채소', ['당근']],
  ['애호박', SHOP_CATS[2], '채소', ['애호박']],
  ['브로콜리', SHOP_CATS[2], '채소', ['브로콜리']],
  ['단호박', SHOP_CATS[2], '채소', ['단호박']],
  ['양배추', SHOP_CATS[2], '채소', ['양배추']],
  ['양파', SHOP_CATS[2], '채소', ['양파']],
  ['감자', SHOP_CATS[2], '채소', ['감자']],
  ['고구마', SHOP_CATS[2], '채소', ['고구마']],
  ['미역', SHOP_CATS[2], '채소', ['미역']],
  ['무', SHOP_CATS[2], '채소', ['무국']],
  ['쌈채소', SHOP_CATS[2], '채소', ['쌈채소'], {noex:true}],
  ['샐러드 채소', SHOP_CATS[2], '채소', ['샐러드'], {noex:true}],
  ['채소(제철)', SHOP_CATS[2], '채소', ['채소', '야채'], {noex:true}],
  ['바나나', SHOP_CATS[3], '과일', ['바나나']],
  ['사과', SHOP_CATS[3], '과일', ['사과']],
  ['배', SHOP_CATS[3], '과일', [/(^|[ ·+(])배([ ·+)]|$)/]],
  ['제철 과일', SHOP_CATS[3], '과일', ['과일'], {noex:true}],
  ['김', SHOP_CATS[4], '곡류', ['김밥'], {keep:true}],
  ['쌀(밥)', SHOP_CATS[4], '곡류', ['라이스', '밥', '죽', '미음', '리소토'], {noex:true}],
  ['오트밀', SHOP_CATS[4], '곡류', ['오트밀']],
  ['식빵', SHOP_CATS[4], '곡류', ['토스트', '샌드위치', '식빵']],
  ['국수', SHOP_CATS[4], '곡류', ['국수']],
  ['파스타', SHOP_CATS[4], '곡류', ['파스타']],
  ['시리얼 (무가당)', SHOP_CATS[4], '곡류', ['시리얼']],
  ['옥수수', SHOP_CATS[4], '곡류', ['옥수수']],
  ['견과류', SHOP_CATS[4], '단백질', ['견과류']],
  ['순한 카레 가루', SHOP_CATS[4], '곡류', ['카레'], {noex:true}],
  ['어묵', SHOP_CATS[4], '단백질', ['어묵']],
  ['김치', SHOP_CATS[4], '채소', ['김치']],
  ['된장', SHOP_CATS[4], '곡류', ['된장'], {noex:true}],
  ['당면', SHOP_CATS[4], '곡류', ['잡채']]
];
const INGBY = new Map(ING.map(e => [e[0], {cat:e[1], grp:e[2], noex:!!(e[4] && e[4].noex)}]));
const BASIC = new Set(['쌀(밥)', '채소(제철)', '제철 과일', '순한 카레 가루', '된장']);
const _ingCache = new Map();
function menuIng(text){
  if (_ingCache.has(text)) return _ingCache.get(text);
  let s = String(text);
  const out = [];
  for (const e of ING) {
    const keep = !!(e[4] && e[4].keep);
    let hit = false;
    for (const k of e[3]) {
      if (k instanceof RegExp) { if (k.test(s)) { hit = true; if (!keep) s = s.replace(k, ' '); } }
      else if (s.includes(k)) { hit = true; if (!keep) s = s.split(k).join(' '); }
    }
    if (hit) out.push(e[0]);
  }
  _ingCache.set(text, out);
  return out;
}
/* 21개월 표의 한 단어 메뉴는 만드는 법에 들어가는 재료까지 함께 봐요 */
const IMPL21 = {'오트밀':['오트밀', '우유', '바나나'], '달걀찜':['달걀'], '두부+달걀':['두부', '달걀']};
const ingsFor = m => IMPL21[m] || menuIng(m);

/* ───────── 외출·도시락, 가족 식사 ───────── */
const GO_COMMON = ['가능하면 보냉팩으로 차갑게(또는 보온 용기로 따뜻하게) 가져가요.', '먹기 전에 손을 씻고, 먹다 남은 것은 아깝더라도 버려요.', '이동 중(차·유모차)에는 먹이지 않고, 앉혀서 먹여요.'];
const GO = {
  'm6:mid': ['이유식은 1회분씩 소분해 보온 용기에 담고, 먹기 직전에 데워서 식혀 줘요.', '숟가락·턱받이·물티슈를 여유 있게 챙겨요.', '수유(모유·분유) 시간을 먼저 고려해 이동 시간을 잡아요.'],
  'm6:late': ['부드럽게 푹 찐 단호박·고구마 스틱', '부드럽게 익힌 브로콜리 송이 (작게)', '잘 익은 바나나 (얇게 으깨거나 아주 작게)', '무른밥 주먹밥 (아주 작고 부드럽게)', '무가당 플레인 요거트 (소분)'],
  m12: ['소고기·채소 미니 주먹밥 (한입보다 작게)', '달걀말이 (잘게 썰어서)', '찐 단호박·고구마 스틱', '두부 부침 (작게 잘라서)', '부드러운 과일 (잘게)', '무가당 플레인 요거트 (소분)'],
  m18: ['소고기·채소 미니 주먹밥 (한입보다 작게)', '채소 달걀 볶음밥 (소분해서 보온)', '달걀말이 (잘게 썰어서)', '찐 고구마·단호박', '두부 부침 (작게 잘라서)', '과일 (작게 잘라서, 포도·방울토마토는 통째로 X)'],
  y2: ['채소 달걀 주먹밥 (작게)', '달걀말이·채소전 (작게 잘라서)', '미니 샌드위치 (작게)', '과일 (작게 잘라서, 포도·방울토마토는 통째로 X)', '치즈 (조금)', '삶은 달걀'],
  y3: ['주먹밥·미니 김밥 (한입 크기로 썰어서)', '미니 샌드위치', '삶은 달걀·치즈', '과일 컵 (먹기 좋게 잘라서)', '고구마·감자', '플레인 요거트'],
  y5: ['김밥·주먹밥 (한입 크기)', '샌드위치·토스트', '삶은 달걀·치즈', '과일 컵', '닭고기·채소 볶음 (꼬치는 빼고)', '플레인 요거트'],
  y7: ['김밥·샌드위치·주먹밥', '삶은 달걀·치즈·과일', '채소 스틱과 소스', '고구마·감자', '견과류는 알레르기를 확인하고 소량'],
  y10: ['김밥·샌드위치·주먹밥', '삶은 달걀·치즈·과일', '닭가슴살 샐러드', '고구마·감자', '견과류는 알레르기를 확인하고 소량']
};
const FAM_TODDLER = {
  rules: ['간·양념을 하기 전에 아이 몫을 먼저 덜어요.', '작게 썰거나 으깨고, 국물보다 건더기 위주로 줘요.', '맵고 짠 음식(김치·젓갈·장아찌)과 날것(회·육회 등)은 주지 않아요.', '튀김은 주지 말고, 구이·찜·조림으로 바꿔요.'],
  table: [['미역국·무국', '간하기 전에 건더기와 국물을 덜어요. 건더기는 잘게 썰어요.'],
    ['불고기·제육', '양념 전에 고기를 덜어 따로 익히거나 양념을 아주 약하게 해요. 한입보다 작게 썰어요.'],
    ['생선구이', '소금 간이 안 된 속살만 골라 가시를 꼼꼼히 발라 줘요.'],
    ['볶음밥·덮밥', '간하기 전에 아이 몫을 덜어 따로 볶아요.'],
    ['나물·채소 반찬', '무치기 전에 덜어 잘게 다져요. 질긴 줄기는 빼요.'],
    ['국수', '면을 짧게 자르고, 국물은 싱겁게 하거나 건더기 위주로 줘요.'],
    ['달걀 요리', '달걀말이·달걀찜 모두 완전히 익혀서 줘요.']]
};
const FAM_CHILD = {
  rules: ['아이 몫은 맵게 하기 전에 먼저 덜어요.', '국·찌개는 건더기 위주로, 국물은 조금만 줘요.', '짠 반찬(김치·젓갈·장아찌)은 조금만 곁들여요.', '회·육회 같은 날것보다 익힌 음식 위주로 먹어요.'],
  table: [['제육·닭갈비', '고추장 양념 전에 덜어 간장 양념으로 약하게 해요.'],
    ['김치찌개', '김치를 물에 헹궈 건더기 위주로 줘요.'],
    ['라면·인스턴트', '스프를 반만 쓰고 채소·달걀을 더해요. 자주는 줄여요.'],
    ['튀김·돈가스', '오븐이나 에어프라이어로 기름을 줄여요.']]
};
const FAM = {
  'm6:late': {rules: ['어른 반찬은 소금·양념을 하기 전에 덜어 푹 익혀 잘게 다져요.', '국물보다 건더기를 줘요. 매운 음식과 날것은 주지 않아요.', '꿀이 든 음식은 12개월 전에는 주지 않아요.'], table: []},
  m12: FAM_TODDLER, m18: FAM_TODDLER, y2: FAM_TODDLER,
  y3: FAM_CHILD, y5: FAM_CHILD, y7: FAM_CHILD, y10: FAM_CHILD
};
/* 새 재료 진도표 (이유식·유아식 초반) */
const FIRSTS = ['쌀(밥)', '소고기', '닭고기', '생선', '달걀', '두부', '애호박', '감자', '고구마', '단호박', '브로콜리', '당근', '양배추', '시금치', '바나나', '요거트', '치즈', '우유'];
const TRIED_KEYS = ['m6:early', 'm6:mid', 'm6:late', 'm12', 'm18', 'y2'];
const CUBE_KEYS = ['m6:mid', 'm6:late', 'm12', 'm18', 'y2'];
const CUBE_VEG = ['당근', '애호박', '브로콜리', '양파', '단호박', '시금치', '양배추', '감자', '고구마'];
const PROT_CUBE = ['소고기', '닭고기', '돼지고기', '생선', '참치'];

/* ───────── 이 기기에 저장하는 값 ─────────
   단계 선택·다시 짜기 횟수·제외 재료·메뉴 평가·새 재료 기록·장보기 체크·이번 주 메뉴. 구글 백업에는 들어가지 않아요. */
const MEAL_KEY = 'nori_meal';
const RATE_MAX = 300;
const ALLMENU = new Set();
Object.keys(MEALS).forEach(b => { const B = MEALS[b]; (B.stages || [B]).forEach(s => (s.pools || []).forEach(p => p.forEach(m => ALLMENU.add(m)))); });
MEAL21.week.forEach(r => r.forEach(m => ALLMENU.add(m)));
MEAL21.ideas.forEach(m => ALLMENU.add(m));
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function cleanMealPref(j){
  j = j && typeof j === 'object' ? j : {};
  const o = {n:0, stage:'', ex:[], rate:{}, tried:{}, shop:{w:'', done:{}}, wk:{}};
  if (Number.isInteger(j.n) && j.n >= 0 && j.n < 1e6) o.n = j.n;
  if (['early', 'mid', 'late'].includes(j.stage)) o.stage = j.stage;
  if (Array.isArray(j.ex)) o.ex = [...new Set(j.ex.filter(x => INGBY.has(x) && !INGBY.get(x).noex))];
  if (j.rate && typeof j.rate === 'object') Object.keys(j.rate).slice(0, RATE_MAX).forEach(k => { if (ALLMENU.has(k) && [-1, 0, 1].includes(j.rate[k])) o.rate[k] = j.rate[k]; });
  if (j.tried && typeof j.tried === 'object') FIRSTS.forEach(k => { const t = j.tried[k]; if (t && typeof t === 'object' && DATE_RE.test(t.d)) o.tried[k] = {d:t.d, r:t.r === 1 ? 1 : 0}; });
  if (j.shop && typeof j.shop === 'object') {
    if (DATE_RE.test(j.shop.w)) o.shop.w = j.shop.w;
    if (j.shop.done && typeof j.shop.done === 'object') Object.keys(j.shop.done).forEach(k => { if (INGBY.has(k) && j.shop.done[k]) o.shop.done[k] = 1; });
  }
  if (j.wk && typeof j.wk === 'object') Object.keys(j.wk).slice(0, 12).forEach(k => {
    const r = j.wk[k];
    if (typeof k === 'string' && k.length < 200 && Array.isArray(r) && r.length === 7 && r.every(row => Array.isArray(row) && row.length >= 1 && row.length <= 3 && row.every(m => ALLMENU.has(m)))) o.wk[k] = r;
  });
  return o;
}
let mealPref = (() => { try { return cleanMealPref(JSON.parse(localStorage.getItem(MEAL_KEY) || '{}')); } catch(e) { return cleanMealPref({}); } })();
function saveMealPref(){ try { localStorage.setItem(MEAL_KEY, JSON.stringify(mealPref)); } catch(e) {} }
const mealOpen = {today:true, week:true, care:true};      // 접고 펼친 상태 (화면을 다시 그려도 유지)
let mealFridge = [];                                       // 냉장고에 있는 재료 (화면에서만 잠깐 써요)

function seeded(seed){
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const menuHasEx = m => ingsFor(m).some(n => mealPref.ex.includes(n));
function weekRows(pools, seed){                 // 칸마다 후보를 섞어 7일을 채워요 (제외 재료 빼고, 잘 먹은 메뉴를 앞에, 안 먹은 메뉴는 뒤로)
  const cols = pools.map((p, c) => {
    let a = p.filter(m => !menuHasEx(m));
    if (!a.length) a = p.slice();
    const ok = a.filter(m => mealPref.rate[m] !== -1);
    if (ok.length >= 4) a = ok;
    const r = seeded(seed + '|' + c);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.filter(m => mealPref.rate[m] === 1).concat(a.filter(m => mealPref.rate[m] !== 1));
  });
  return Array.from({length:7}, (_, d) => cols.map(a => a[d % a.length]));
}
function weekFor(band, S){                       // 한 주 메뉴는 만들어 두고 그 주 내내 같게 (평가·제외는 다음에 짤 때 반영)
  const key = [band, S.id || '', mondayOf(ymd()), mealPref.n, mealPref.ex.slice().sort().join(',')].join('|');
  let r = mealPref.wk[key];
  if (!r) {
    r = weekRows(S.pools, key); mealPref.wk[key] = r;
    const ks = Object.keys(mealPref.wk);
    ks.slice(0, Math.max(0, ks.length - 12)).forEach(k => delete mealPref.wk[k]);
    saveMealPref();
  }
  return r;
}
function mealStageFor(){
  if (mealPref.stage) return mealPref.stage;
  const mo = state.birth ? monthsFrom(state.birth) : null;
  return mo !== null ? (mo <= 6 ? 'early' : mo <= 8 ? 'mid' : 'late') : 'mid';
}
function mealCtx(){
  const band = state.band;
  if (band === 'm18') {
    const M = MEAL21;
    return {band, key:'m18', title:'21개월', cols:['아침', '점심', '저녁'], rows:M.week, m21:true, snack:M.snack, menus:[...new Set(M.week.flat().concat(M.ideas))], S:M, facts:null};
  }
  const B = MEALS[band];
  if (B.none) return {band, key:band, title:B.title, none:true, B};
  let S = B;
  if (B.stages) { const cur = B.stages.find(s => s.id === mealStageFor()) || B.stages[1]; S = Object.assign({}, B, cur); }
  const key = band + (B.stages ? ':' + S.id : '');
  const ladder = !!S.ladder;
  return {band, key, title:B.title, cols:S.cols, rows:ladder ? null : weekFor(band, S), ladder, snack:S.snack, menus:ladder ? [] : [...new Set(S.pools.flat())], S, B};
}

/* ───────── 화면 조각 ───────── */
const ul = a => '<ul>' + a.map(t => `<li>${t}</li>`).join('') + '</ul>';
const sec = (id, title, body, dflt) =>
  `<details class="panel fold" data-fold="${id}"${(id in mealOpen ? mealOpen[id] : dflt) ? ' open' : ''}><summary><h3>${title}</h3></summary>${body}</details>`;
const factsHtml = f => '<dl class="facts">' + f.map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>';
const srcHtml = ids => '<section class="panel src"><h3>참고 자료</h3><ul>' + ids.map(k => `<li><a href="${MEAL_SRC[k][1]}" target="_blank" rel="noopener">${MEAL_SRC[k][0]}</a></li>`).join('') +
  '</ul><p class="small">끼니 횟수와 양은 보건복지부 아이사랑 단계별 안내를 정리한 자료 기준이고, 메뉴는 이를 바탕으로 구성한 예시예요. 아이의 식욕·성장·알레르기에 맞게 조절하고, 걱정되면 소아청소년과나 영양 상담을 받아 보세요. 의료 조언이 아니에요.</p></section>';
const cell = m => esc(m) + (menuHasEx(m) ? ' ⚠️' : '');

function weekTable(cols, rows, idx){
  return `<div class="meal-week" role="table" aria-label="일주일 식단" style="--n:${cols.length}">` +
    '<div class="mw-row mw-head" role="row"><span role="columnheader">요일</span>' + cols.map(n => `<span role="columnheader">${n}</span>`).join('') + '</div>' +
    rows.map((r,i) => `<div class="mw-row${i === idx ? ' now' : ''}" role="row"><span role="rowheader">${DAY_NAMES[i]}</span>${r.map(x => `<span role="cell">${cell(x)}</span>`).join('')}</div>`).join('') + '</div>';
}
function todayRated(cols, row){
  return '<div class="meal-rows">' + cols.map((n, i) => {
    const m = row[i], r = mealPref.rate[m];
    const b = (v, ic, lab) => `<button type="button" class="rt" data-act="ml-rate" data-menu="${esc(m)}" data-val="${v}" aria-pressed="${r === v}" aria-label="${esc(m)} ${lab}">${ic}</button>`;
    return `<div class="mr"><span class="ml">${n}</span><strong>${cell(m)}</strong><span class="rates">${b(1, '😋', '잘 먹었어요')}${b(0, '😐', '보통이에요')}${b(-1, '🙅', '안 먹었어요')}</span></div>`;
  }).join('') + '</div>';
}

/* 하루 균형 체크 */
function balanceHtml(c, row){
  const have = new Set();
  row.forEach((m, i) => {
    ingsFor(m).forEach(n => have.add(INGBY.get(n).grp));
    if (c.m21 && i > 0) { have.add('곡류'); have.add('채소'); }   // 21개월 표: 점심·저녁은 밥 + 채소 큐브
  });
  const miss = GROUPS.filter(g => !have.has(g));
  const chips = '<div class="bal">' + GROUPS.map(g => `<span class="${have.has(g) ? 'ok' : ''}">${have.has(g) ? '✓' : '○'} ${g}</span>`).join('') + '</div>';
  let hint = '<p class="small" style="margin-top:6px">오늘 식사만으로 다섯 가지 식품군이 모두 들어 있어요.</p>';
  if (miss.length) {
    const sug = miss.map(g => { const s = (c.snack || []).find(x => ingsFor(x).some(n => INGBY.get(n).grp === g)); return s ? `${g}: ${s}` : g; });
    hint = `<p class="small" style="margin-top:6px">식사에 부족한 식품군은 간식이나 우유로 채워 보세요. (${sug.map(esc).join(' · ')})</p>`;
  }
  return chips + hint;
}

/* 장보기 */
function shopState(){
  const w = mondayOf(ymd());
  if (mealPref.shop.w !== w) mealPref.shop = {w, done:{}};
  return mealPref.shop;
}
function shopList(c){
  const map = new Map();
  const add = (n, k, note) => {
    if (!INGBY.has(n) || mealPref.ex.includes(n)) return;
    const e = map.get(n) || {n, cat:INGBY.get(n).cat, c:0, note:''};
    e.c += k; if (note) e.note = e.note || note; map.set(n, e);
  };
  c.rows.forEach(r => r.forEach(m => ingsFor(m).forEach(n => add(n, 1))));
  if (c.m21) { add('쌀(밥)', 14); ['당근', '애호박', '브로콜리', '양파', '단호박', '시금치', '양배추'].forEach(n => add(n, 0, '큐브용')); }
  (c.snack || []).forEach(s => ingsFor(s).forEach(n => add(n, 0, '간식')));
  return SHOP_CATS.map(cat => ({cat, items:[...map.values()].filter(e => e.cat === cat).sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, 'ko'))})).filter(g => g.items.length);
}
function shopHtml(c){
  const sh = shopState(), L = shopList(c);
  const all = L.reduce((s, g) => s + g.items.length, 0), done = L.reduce((s, g) => s + g.items.filter(i => sh.done[i.n]).length, 0);
  return `<p class="small">이번 주 식단(${c.title}) 기준이에요. 이미 있거나 산 재료는 눌러서 체크해요. (${done}/${all}) 횟수는 이번 주 식단에 나오는 횟수예요.</p>` +
    L.map(g => `<h4 class="shop-h">${g.cat}</h4><div class="shop">${g.items.map(it => {
      const on = !!sh.done[it.n];
      return `<button type="button" class="buy" data-act="ml-buy" data-val="${esc(it.n)}" aria-pressed="${on}"><span class="bx" aria-hidden="true">${on ? '✓' : ''}</span><span class="bn">${esc(it.n)}</span><span class="bc">${it.c > 0 ? it.c + '회' : esc(it.note)}</span></button>`;
    }).join('')}</div>`).join('') +
    '<div class="rowbtn"><button type="button" class="btn ghost block" data-act="ml-copy">📋 장보기 목록 복사</button></div>' +
    '<div class="rowbtn"><button type="button" class="btn ghost block" data-act="ml-buyclear">체크 모두 지우기</button></div>';
}
function shopText(c){
  const sh = shopState();
  return '🛒 이번 주 장보기 (' + c.title + ', ' + mondayOf(ymd()) + ' 주)\n' + shopList(c).map(g => '\n[' + g.cat + ']\n' + g.items.filter(i => !sh.done[i.n]).map(i => '- ' + i.n + (i.c > 0 ? ' (' + i.c + '회)' : i.note ? ' (' + i.note + ')' : '')).join('\n')).filter(t => t.includes('- ')).join('\n');
}

/* 만들어 얼리기 계획 */
function prepHtml(c){
  const cnt = {};
  c.rows.forEach(r => r.forEach(m => ingsFor(m).forEach(n => { if (PROT_CUBE.includes(n) && !mealPref.ex.includes(n)) cnt[n] = (cnt[n] || 0) + 1; })));
  const veg = [...new Set(shopList(c).flatMap(g => g.items.map(i => i.n)).filter(n => CUBE_VEG.includes(n)))];
  const vegTxt = veg.length ? veg.join(', ') : '당근, 애호박, 브로콜리, 단호박';
  let prot;
  if (c.m21) prot = `<table class="mtable"><thead><tr><th>단백질 재료</th><th>1주</th><th>4주</th></tr></thead><tbody>${MEAL21.protein.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table><p class="small" style="margin-top:6px">보호자 자료의 분량이에요. 두부와 달걀은 그때그때 써요.</p>`;
  else {
    const rows = PROT_CUBE.filter(n => cnt[n]);
    prot = rows.length ? `<table class="mtable"><thead><tr><th>단백질 재료</th><th>이번 주 필요한 칸</th></tr></thead><tbody>${rows.map(n => `<tr><td>${n}</td><td>${cnt[n]}칸</td></tr>`).join('')}</tbody></table><p class="small" style="margin-top:6px">한 끼에 한 칸으로 계산했어요. 1칸의 양은 아이가 먹는 양에 맞춰 정해요. 두부와 달걀은 그때그때 써요.</p>` : '<p class="small">이번 주에는 고기·생선 큐브가 따로 필요하지 않아요.</p>';
  }
  const texture = ['m6:mid', 'm6:late'].includes(c.key) ? ' 이유식 단계에 맞는 굵기로 곱게(중기) 또는 잘게(후기) 다져요.' : '';
  return `<ol class="steps"><li><b>장보기</b>: 장보기 목록에서 고기·생선과 채소를 먼저 사요.</li>` +
    `<li><b>채소 큐브</b>: 이번 주 채소(${vegTxt})를 다져 푹 익힌 뒤 식혀 얼려요. 끼니마다 1~2칸을 쓰면 돼요.${texture}</li>` +
    `<li><b>단백질 큐브</b>: 고기·생선은 익혀서 잘게 다진 뒤 식혀 칸에 담아요.</li>` +
    `<li><b>보관</b>: 완전히 식힌 뒤 칸마다 날짜를 적어 냉동해요.</li>` +
    `<li><b>매일</b>: 오늘 먹을 큐브만 꺼내 뜨겁게 데운 뒤 식혀서 줘요.</li></ol>` + prot +
    '<h4 class="shop-h">보관 규칙 (보호자 자료)</h4>' + ul(MEAL21.keep);
}

/* 냉장고 재료로 메뉴 찾기 */
function fridgeHtml(c){
  const names = ING.map(e => e[0]).filter(n => !INGBY.get(n).noex && !mealPref.ex.includes(n) && c.menus.some(m => ingsFor(m).includes(n)));
  const sel = mealFridge.filter(n => names.includes(n));
  const chips = '<div class="chips">' + names.map(n => `<button type="button" class="chip" data-act="ml-fr" data-val="${esc(n)}" aria-pressed="${sel.includes(n)}">${esc(n)}</button>`).join('') + '</div>';
  let res = '<p class="small" style="margin-top:10px">집에 있는 재료를 눌러 보세요. 그 재료가 들어가는 메뉴를 찾아 드려요.</p>';
  if (sel.length) {
    const r = c.menus.filter(m => !menuHasEx(m)).map(m => { const g = ingsFor(m); return {m, hit:g.filter(n => sel.includes(n)), miss:g.filter(n => !sel.includes(n) && !BASIC.has(n))}; })
      .filter(x => x.hit.length).sort((a, b) => b.hit.length - a.hit.length || a.miss.length - b.miss.length).slice(0, 10);
    res = r.length ? '<ul class="frres">' + r.map(x => `<li><b>${esc(x.m)}</b><br><span class="small">${x.miss.length ? '더 필요한 재료: ' + esc(x.miss.join(', ')) : '지금 있는 재료로 만들 수 있어요 ✓'}</span></li>`).join('') + '</ul>' : '<p class="small" style="margin-top:10px">고른 재료가 들어가는 메뉴가 이 연령에는 없어요.</p>';
    res += '<div class="rowbtn"><button type="button" class="btn ghost block" data-act="ml-frclear">선택 지우기</button></div>';
  }
  return chips + res;
}

/* 제외 재료 */
function exHtml(){
  const names = ING.map(e => e[0]).filter(n => !INGBY.get(n).noex);
  return '<p class="small" style="margin-bottom:8px">알레르기가 있거나 먹이지 않는 재료를 눌러 두면, 새로 짜는 식단·장보기·냉장고 찾기에서 빠져요. (이 기기에만 저장돼요)</p>' +
    '<div class="chips">' + names.map(n => `<button type="button" class="chip" data-act="ml-ex" data-val="${esc(n)}" aria-pressed="${mealPref.ex.includes(n)}">${esc(n)}</button>`).join('') + '</div>' +
    (mealPref.ex.length ? '<p class="small" style="margin-top:10px">⚠️ 표시는 제외한 재료가 들어 있는 메뉴예요. 이번 주 식단은 &quot;🎲 다시 짜기&quot;를 누르면 새로 반영돼요.</p>' : '') +
    '<p class="small" style="margin-top:8px">알레르기가 의심되면 먼저 소아청소년과와 상담하세요.</p>';
}

/* 새 재료 진도표 */
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 864e5);
function triedHtml(){
  const t = mealPref.tried, ds = Object.keys(t).map(k => t[k].d).sort();
  let hint = '<p class="small">먹여 본 재료를 눌러 기록해요. 새 재료는 3~5일 간격으로 한 가지씩 시도해요.</p>';
  if (ds.length) {
    const last = ds[ds.length - 1], gap = daysBetween(last, ymd());
    hint += gap < 0 ? '' : gap < 3 ? `<p class="meal-warn">마지막 새 재료는 ${gap === 0 ? '오늘' : gap + '일 전'}이에요. ${3 - gap}일 더 지켜본 뒤 다음 재료를 시도해요.</p>` : `<p class="meal-ok">마지막 새 재료를 먹인 지 ${gap}일 지났어요. 새 재료를 시도해도 좋아요.</p>`;
  }
  const rows = FIRSTS.map(n => {
    const x = t[n];
    return `<div class="try"><button type="button" class="tbtn" data-act="ml-try" data-val="${esc(n)}" aria-pressed="${!!x}"><span class="bx" aria-hidden="true">${x ? '✓' : ''}</span><span class="bn">${esc(n)}</span><span class="bc">${x ? x.d.slice(5).replace('-', '/') : ''}</span></button>` +
      (x ? `<button type="button" class="rx" data-act="ml-react" data-val="${esc(n)}" aria-pressed="${x.r === 1}" aria-label="${esc(n)} 반응 있음">⚠️ 반응</button>` : '') + '</div>';
  }).join('');
  const bad = FIRSTS.filter(n => t[n] && t[n].r === 1);
  return hint + `<p class="small" style="margin:8px 0">먹여 본 재료 ${Object.keys(t).length}/${FIRSTS.length}</p>` + rows +
    (bad.length ? `<p class="meal-warn">반응이 있었던 재료(${esc(bad.join(', '))})는 먹이기 전에 소아청소년과와 상의해요.</p>` : '');
}

/* 잘 먹은·안 먹은 메뉴 */
function ratedHtml(){
  const r = mealPref.rate, liked = Object.keys(r).filter(k => r[k] === 1), no = Object.keys(r).filter(k => r[k] === -1);
  if (!liked.length && !no.length) return '<p class="small">오늘의 식단에서 😋 / 🙅를 눌러 기록하면 여기에 모여요. 다음에 짤 식단에는 잘 먹은 메뉴가 앞에, 안 먹은 메뉴는 뒤로 가요.</p>';
  const li = (k, v) => `<li>${esc(k)} <button type="button" class="x" data-act="ml-rate" data-menu="${esc(k)}" data-val="${v}" aria-label="${esc(k)} 기록 지우기">×</button></li>`;
  return (liked.length ? '<h4 class="shop-h">😋 잘 먹었어요</h4><ul class="rl">' + liked.map(k => li(k, 1)).join('') + '</ul>' : '') +
    (no.length ? '<h4 class="shop-h">🙅 안 먹었어요</h4><ul class="rl">' + no.map(k => li(k, -1)).join('') + '</ul><p class="small" style="margin-top:6px">안 먹은 재료는 모양이나 조리법(죽 → 볶음밥 등)을 바꿔 다른 날 다시 내밀어 봐요. 억지로 먹이지는 않아요.</p>' : '');
}

/* 외출·도시락 / 가족 식사 */
const goHtml = c => ul((GO[c.key] || []).map(esc).concat(GO_COMMON.map(esc)));
function famHtml(c){
  const F = FAM[c.key]; if (!F) return '';
  return ul(F.rules.map(esc)) + (F.table.length ? '<table class="mtable" style="margin-top:8px"><thead><tr><th>어른 음식</th><th>아이용으로 바꾸기</th></tr></thead><tbody>' + F.table.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('') + '</tbody></table>' : '');
}

/* 새 기능 구역들을 한꺼번에 */
function extras(c){
  let h = '';
  if (c.rows) {
    h += sec('shop', '🛒 이번 주 장보기 목록', shopHtml(c), false);
    if (CUBE_KEYS.includes(c.key)) h += sec('prep', '🧊 주말에 만들어 얼리기', prepHtml(c), false);
    h += sec('fridge', '🥕 냉장고 재료로 메뉴 찾기', fridgeHtml(c), false);
  }
  h += sec('exc', '🚫 제외할 재료 (알레르기·안 먹는 것)', exHtml(), false);
  if (c.rows) h += sec('rated', '😋 잘 먹은 · 🙅 안 먹은 메뉴', ratedHtml(), false);
  if (TRIED_KEYS.includes(c.key)) h += sec('tried', '🌱 새 재료 진도표', triedHtml(), false);
  if (GO[c.key]) h += sec('go', '🧳 외출·도시락', goHtml(c), false);
  if (FAM[c.key]) h += sec('fam', '👨‍👩‍👦 가족 식사에서 덜어 주기', famHtml(c), false);
  return h;
}

/* ───────── 화면 ───────── */
function viewMeal21(c){
  const idx = (new Date().getDay() + 6) % 7, M = MEAL21;
  return `<section class="panel"><h2>🍚 21개월 간단 식단</h2><p class="meal-formula">${M.formula}</p>
      <p class="small" style="margin-top:8px">보호자가 정리한 자료예요. 미리 만들어 얼려 두고 조합해서 주는 방식이고, 아이가 먹는 양과 상태에 맞춰 조절해요.</p></section>` +
    sec('today', '오늘의 식단 (' + DAY_NAMES[idx] + '요일)', todayRated(c.cols, M.week[idx]) + balanceHtml(c, M.week[idx]), true) +
    sec('week', '일주일 식단', weekTable(c.cols, M.week, idx) + '<p class="small" style="margin-top:8px">매주 반복해요. 오늘 요일이 강조돼요.</p>', true) +
    extras(c) +
    sec('ideas', '점심·저녁 메뉴 아이디어 (바꿔 먹기)', ul(M.ideas.filter(m => !menuHasEx(m)).map(esc)), false) +
    sec('cube', '1. 채소 큐브 만들어 두기', `<p class="small">채소 큐브 (1개 약 2큰술)</p><ol>${M.cube.map(t => `<li>${t}</li>`).join('')}</ol>`, false) +
    sec('prot', '2. 단백질 큐브 만들어 두기', `<p class="small" style="margin-bottom:8px">1칸 약 30g, 익혀서 잘게</p><table class="mtable"><thead><tr><th>단백질 재료</th><th>1주</th><th>4주</th></tr></thead><tbody>${M.protein.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table><p class="small" style="margin-top:8px">두부와 달걀은 그때그때 사용해요.</p>`, false) +
    sec('recipe', '3. 메뉴 만드는 법', `<div class="meal-recipes">${M.recipes.map(r => `<p><b>${r[0]}</b><br>${r[1]}</p>`).join('')}</div>`, false) +
    sec('keep', '4. 보관', ul(M.keep), false) +
    sec('care', '⚠️ 주의할 점', ul(M.care), true) +
    '<p class="small" style="margin-top:12px">보호자가 정리한 자료를 옮긴 것이며 의료 조언이 아니에요. 알레르기가 걱정되거나 이유식·영양이 고민되면 소아청소년과나 영양 상담을 받아 보세요.</p>';
}

function viewMeal(){
  const c = mealCtx();
  if (c.m21) return viewMeal21(c);
  const B = c.B, S = c.S, idx = (new Date().getDay() + 6) % 7;
  let stageChips = '';
  if (B.stages) stageChips = '<div class="chips" style="margin-top:10px">' + B.stages.map(s => `<button type="button" class="chip" data-act="ml-stage" data-val="${s.id}" aria-pressed="${s.id === S.id}">${s.label}</button>`).join('') + '</div>';
  if (c.none) return `<section class="panel"><h2>🍚 ${B.title} 식단</h2>${factsHtml(B.facts)}</section>` + sec('tips', '이 시기에는', ul(B.tips), true) + sec('care', '⚠️ 주의할 점', ul(B.care), true) + srcHtml(B.src);
  let html = `<section class="panel"><h2>🍚 ${B.title} 식단</h2>${stageChips}${factsHtml(S.facts)}</section>`;
  if (c.ladder) {
    html += sec('ladder', '새 재료 늘려 가는 순서 (예시)', `<table class="mtable"><tbody>${S.ladderRows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</tbody></table><p class="small" style="margin-top:8px">초기에는 매일 같은 메뉴여도 괜찮아요. 새 재료는 3~5일 간격으로 한 가지씩 늘려요.</p>`, true) + extras(c);
  } else {
    const row = c.rows[idx], sn = S.snack ? S.snack.map((_, i) => S.snack[(idx * 2 + i) % S.snack.length]).slice(0, 2) : null;
    html += sec('today', '오늘의 식단 (' + DAY_NAMES[idx] + '요일)', todayRated(c.cols, row) + balanceHtml(c, row) + (sn ? `<p class="small" style="margin-top:10px">간식 아이디어: ${sn.map(esc).join(', ')}</p>` : ''), true);
    html += sec('week', '이번 주 식단', weekTable(c.cols, c.rows, idx) +
      '<div class="rowbtn"><button type="button" class="btn ghost block" data-act="ml-reroll">🎲 이번 주 메뉴 다시 짜기</button></div>' +
      '<p class="small" style="margin-top:8px">주마다 메뉴가 바뀌어요. 오늘 요일이 강조돼요.</p>', true);
    html += extras(c);
    if (S.snack) html += sec('snack', '간식 아이디어', ul(S.snack.filter(m => !menuHasEx(m)).map(esc)), false);
  }
  return html + sec('tips', '이렇게 하면 편해요', ul(S.tips), false) + sec('care', '⚠️ 주의할 점', ul(B.care), true) + srcHtml(B.src);
}

/* ───────── 동작 ───────── */
function copyText(t){
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
  return new Promise((ok, no) => {
    try {
      const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0;top:0';
      document.body.appendChild(a); a.select();
      const r = document.execCommand('copy'); a.remove(); r ? ok() : no();
    } catch(e) { no(e); }
  });
}
function mealAction(act, el){
  const v = el && el.dataset ? el.dataset.val : '';
  if (act === 'reroll') { mealPref.n++; saveMealPref(); toast('이번 주 메뉴를 새로 짰어요'); }
  else if (act === 'stage') { if (['early', 'mid', 'late'].includes(v)) { mealPref.stage = v; saveMealPref(); } }
  else if (act === 'buy') { if (INGBY.has(v)) { const sh = shopState(); if (sh.done[v]) delete sh.done[v]; else sh.done[v] = 1; saveMealPref(); } }
  else if (act === 'buyclear') { shopState(); mealPref.shop.done = {}; saveMealPref(); }
  else if (act === 'copy') {
    const c = mealCtx(); if (!c.rows) return;
    copyText(shopText(c)).then(() => toast('장보기 목록을 복사했어요'), () => toast('복사하지 못했어요. 목록을 직접 선택해 복사해 주세요'));
    return;
  }
  else if (act === 'fr') { if (INGBY.has(v)) { const i = mealFridge.indexOf(v); if (i >= 0) mealFridge.splice(i, 1); else mealFridge.push(v); } }
  else if (act === 'frclear') mealFridge = [];
  else if (act === 'ex') {
    if (INGBY.has(v) && !INGBY.get(v).noex) { const i = mealPref.ex.indexOf(v); if (i >= 0) mealPref.ex.splice(i, 1); else mealPref.ex.push(v); saveMealPref(); }
  }
  else if (act === 'rate') {
    const m = el.dataset.menu, n = Number(v);
    if (ALLMENU.has(m) && [-1, 0, 1].includes(n)) {
      if (mealPref.rate[m] === n) delete mealPref.rate[m];
      else if (m in mealPref.rate || Object.keys(mealPref.rate).length < RATE_MAX) mealPref.rate[m] = n;
      else { toast('기록이 너무 많아요. 오래된 기록을 지워 주세요'); return; }
      saveMealPref();
    }
  }
  else if (act === 'try') {
    if (FIRSTS.includes(v)) { if (mealPref.tried[v]) delete mealPref.tried[v]; else mealPref.tried[v] = {d:ymd(), r:0}; saveMealPref(); }
  }
  else if (act === 'react') { if (mealPref.tried[v]) { mealPref.tried[v].r = mealPref.tried[v].r === 1 ? 0 : 1; saveMealPref(); } }
  render();
}

document.addEventListener('toggle', e => {
  const f = e.target;
  if (f && f.dataset && f.dataset.fold) mealOpen[f.dataset.fold] = f.open;
}, true);
