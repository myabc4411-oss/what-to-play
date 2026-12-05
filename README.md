# 오늘 뭐 놀지 🎲

0~12세 연령대별 놀이 364가지를 추천하는 모바일 웹앱(PWA)입니다. 빌드 도구 없이 정적 파일만으로 동작합니다.

- 앱 주소: https://myabc4411-oss.github.io/what-to-play/

## 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` / `style.css` / `app.js` | 화면과 동작 |
| `data.js` | **놀이·연령 안내 데이터 (놀이를 고칠 때는 이 파일만)** |
| `plan.js` | 주간 놀이 계획 |
| `meal.js` | 식단 탭 (연령별 식단·장보기·얼리기·냉장고 찾기 등, 이 파일만 고치면 됨) |
| `mine.js` | 내가 만든 놀이 기록 |
| `backup.js` | 구글 드라이브 백업·복원 |
| `sw.js` | 서비스워커 (오프라인 + 자동 업데이트) |
| `manifest.webmanifest`, `icons/` | 설치형 앱 정보와 아이콘 |
| `privacy.html` | 개인정보 처리방침 |
| `PLAY_STORE.md` | 구글 플레이 등록 준비 메모 |
| `.github/workflows/pages.yml` | GitHub Pages 자동 배포 |

## 놀이 추가하기

`data.js`의 `DATA` 연령대 배열에 한 줄을 추가합니다.

```
[분야, 제목, 분, 장소(i 집 / o 바깥 / b 어디서나), 강도(1 차분 2 보통 3 신나게), 준비물, '방법1|방법2|방법3', 자라는 힘, 안전]
```

같은 연령대 안에서 제목은 겹치지 않게 하고, 제목을 바꾸면 그 놀이의 찜·기록은 연결이 끊어집니다.

## 구글 드라이브 백업

- 클라이언트 ID는 `backup.js` 의 `GOOGLE_CLIENT_ID` 입니다. 이 앱 전용 Google Cloud 프로젝트 `what-to-play`(ID `what-to-play-516116`)의 웹 클라이언트 `what-to-play web` 입니다.
- 프로젝트를 바꾸거나 지우면 기존 백업(앱 전용 폴더)을 읽을 수 없게 됩니다.
- 승인된 JavaScript 원본에 `https://myabc4411-oss.github.io` 가 있어야 합니다.
- 권한은 `drive.appdata` 하나이고, 파일 이름은 `what-to-play-backup.json` 입니다.
- 로그아웃은 이 기기의 연결만 해제합니다. 권한 취소(revoke)는 다른 기기의 연결까지 끊으므로 하지 않습니다.

## 배포

저장소 Settings → Pages → Source 를 **GitHub Actions** 로 두면 `main`에 올릴 때마다 자동 배포됩니다.
배포할 때 커밋 해시가 `sw.js`에 들어가 설치된 앱이 새 버전을 감지합니다.

## 뒤로가기

놀이 상세 → 보던 탭 → 오늘 놀이(첫 화면) → 앱 종료 순서입니다.

## 로컬에서 확인

```bash
python3 -m http.server 8000   # 후 http://localhost:8000
```
