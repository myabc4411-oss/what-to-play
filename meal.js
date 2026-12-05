'use strict';
/* 오늘 뭐 놀지 — 식단 탭 (21개월 아기 간단 식단)
 * 보호자가 직접 정리한 "아기 간단 식단 21개월" 자료를 그대로 옮겼어요. 고칠 때는 이 파일만 고치면 돼요. */

const MEAL = {
  formula: '밥 80g 안팎 + 단백질 1칸 + 채소 큐브 1~2개 (먹는 양에 맞춰 조절)',
  cube: {
    title: '채소 큐브 (1개 약 2큰술)',
    steps: ['당근, 애호박, 브로콜리, 양파를 잘게 다져요. 믹서기는 짧게 끊어서 써요.',
      '물을 조금 넣고 푹 익힌 뒤 식혀서 얼려요.',
      '다음엔 단호박, 시금치, 양배추로 바꿔요. 시금치는 따로 데쳐서 물기를 짜요.']
  },
  protein: {
    title: '단백질 큐브 (1칸 약 30g, 익혀서 잘게)',
    rows: [['다진 소고기','150g (5칸)','600g (20칸)'], ['닭안심','120g (4칸)','480g (16칸)'], ['순살 대구 (가시 확인)','90g (3칸)','360g (12칸)']],
    note: '두부와 달걀은 그때그때 사용해요.'
  },
  week: [   // 월~일: [아침, 점심, 저녁]
    ['오트밀','소고기','닭고기'], ['달걀찜','생선','두부+소고기'], ['오트밀','닭고기','소고기'], ['달걀찜','두부+달걀','생선'],
    ['오트밀','소고기','닭고기'], ['달걀찜','두부+소고기','생선'], ['오트밀','닭고기','두부+달걀']
  ],
  recipes: [
    ['오트밀', '오트밀 3큰술 + 우유 100ml를 데우고 바나나를 섞어요.'],
    ['달걀찜', '달걀 1개 + 물 3큰술 + 채소 큐브를 넣고 완전히 익혀요. 밥을 조금 곁들여요.'],
    ['점심·저녁', '덮밥, 죽, 볶음밥, 리소토 중 편한 방식으로 만들어요.'],
    ['간식 (하루 1~2번)', '과일, 찐 고구마, 무가당 플레인 요거트']
  ],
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

const mealOpen = {today:true, week:true};      // 접고 펼친 상태 (화면을 다시 그려도 유지)
const MEAL_NAMES = ['아침','점심','저녁'];

function viewMeal(){
  const idx = (new Date().getDay() + 6) % 7, ul = a => '<ul>' + a.map(t => `<li>${t}</li>`).join('') + '</ul>';
  const sec = (id, title, body, dflt) =>
    `<details class="panel fold" data-fold="${id}"${(id in mealOpen ? mealOpen[id] : dflt) ? ' open' : ''}><summary><h3>${title}</h3></summary>${body}</details>`;
  const t = MEAL.week[idx];
  const today = `<div class="meal-today">${MEAL_NAMES.map((n,i) => `<div><span>${n}</span><strong>${t[i]}</strong></div>`).join('')}</div>`;
  const week = '<div class="meal-week" role="table" aria-label="일주일 식단">' +
    '<div class="mw-row mw-head" role="row"><span role="columnheader">요일</span>' + MEAL_NAMES.map(n => `<span role="columnheader">${n}</span>`).join('') + '</div>' +
    MEAL.week.map((r,i) => `<div class="mw-row${i === idx ? ' now' : ''}" role="row"><span role="rowheader">${DAY_NAMES[i]}</span>${r.map(x => `<span role="cell">${x}</span>`).join('')}</div>`).join('') + '</div>' +
    '<p class="small" style="margin-top:8px">매주 반복해요. 오늘 요일이 강조돼요.</p>';
  const prot = `<table class="mtable"><thead><tr><th>단백질 재료</th><th>1주</th><th>4주</th></tr></thead><tbody>` +
    MEAL.protein.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') + `</tbody></table><p class="small" style="margin-top:8px">${MEAL.protein.note}</p>`;
  return `<section class="panel"><h2>🍚 21개월 간단 식단</h2>
      <p class="meal-formula">${MEAL.formula}</p>
      <p class="small" style="margin-top:8px">미리 만들어 얼려 두고 조합해서 주는 방식이에요. 아이가 먹는 양과 상태에 맞춰 조절해 주세요.</p>
      ${state.band !== 'm18' ? '<p class="warn" style="margin-top:10px">이 식단표는 21개월 기준이에요. 다른 월령은 양과 재료를 그 시기에 맞게 바꿔 주세요.</p>' : ''}</section>` +
    sec('today', '오늘의 식단 (' + DAY_NAMES[idx] + '요일)', today, true) +
    sec('week', '일주일 식단', week, true) +
    sec('cube', '1. 채소 큐브 만들어 두기', `<p class="small">${MEAL.cube.title}</p><ol>${MEAL.cube.steps.map(t => `<li>${t}</li>`).join('')}</ol>`, false) +
    sec('prot', '2. 단백질 큐브 만들어 두기', `<p class="small" style="margin-bottom:8px">${MEAL.protein.title}</p>` + prot, false) +
    sec('recipe', '3. 메뉴 만드는 법', `<div class="meal-recipes">${MEAL.recipes.map(r => `<p><b>${r[0]}</b><br>${r[1]}</p>`).join('')}</div>`, false) +
    sec('keep', '4. 보관', ul(MEAL.keep), false) +
    sec('care', '⚠️ 주의할 점', ul(MEAL.care), true) +
    '<p class="small" style="margin-top:12px">보호자가 정리한 자료를 옮긴 것이며 의료 조언이 아니에요. 알레르기가 걱정되거나 이유식·영양이 고민되면 소아청소년과나 영양 상담을 받아 보세요.</p>';
}

document.addEventListener('toggle', e => {
  const f = e.target;
  if (f && f.dataset && f.dataset.fold) mealOpen[f.dataset.fold] = f.open;
}, true);
