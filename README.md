# 루미아 마법학교 — 잃어버린 별의 서

Sprite Gen 이미지와 모션으로 만든 순수 Canvas 2D 마법학교 RPG입니다. 캐릭터를 생성하고, 주민과 대화하며, 원소 수호자의 시험과 숲길 몬스터를 만납니다.

![캐릭터 생성 화면](docs/character-creation.png)

## 실행

Node.js 24.x 환경에서 실행하세요. Vercel에서도 같은 버전을 사용하도록 지정했습니다.

```bash
git clone https://github.com/minji5996-creator/game-project-test-.git
cd game-project-test-
npm ci
npm run dev
```

터미널에 표시되는 `http://127.0.0.1:5173/`을 엽니다. 게임 실행에는 이미지 생성 계정이나 API 키가 필요하지 않습니다.

```bash
npm test            # 전투 규칙·몬스터 행동 검사
npm run build      # dist/에 웹 배포용 파일 생성
npm run preview    # 빌드 결과 확인: http://127.0.0.1:4173/
npm run build:offline  # 이미지가 포함된 단일 HTML 생성
```

`build:offline` 결과인 `Lumia-Magic-Academy-2D.html`은 브라우저에서 직접 열 수 있습니다. 생성 HTML은 이미지를 중복 포함하는 큰 파생 파일이므로 Git에 넣지 않고, 필요할 때 생성합니다. `index.html`, `arcana.html`, `arcana2d.html`은 같은 게임의 진입점입니다.

## Vercel 배포

Vercel에서 이 GitHub 저장소를 **Import**하고 Root Directory를 `.`으로 둡니다. `vercel.json`과 `package.json`에 다음 설정이 포함되어 있습니다.

| 항목 | 설정 |
|---|---|
| Framework | Vite |
| Node.js | 24.x |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| 서버 환경 변수 | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` |

세 HTML 진입점을 그대로 빌드합니다. 파일명에 내용 해시가 들어간 `/assets/`는 1년 캐시하고 HTML은 재검증하도록 설정했습니다. 별도의 SPA rewrite는 필요하지 않습니다. 참고: [Vercel Vite 안내](https://vercel.com/docs/frameworks/frontend/vite), [프로젝트 설정](https://vercel.com/docs/project-configuration/vercel-json).

### 로딩 최적화와 이미지 유지

- 첫 화면에는 작은 선택 카드와 현재 선택한 외형의 모션 레이어 4개만 불러옵니다. 학교 배경·몬스터는 입학할 때, 큰 NPC 일러스트는 대화할 때 불러옵니다.
- 고해상도 원본 레이어의 메모리 캐시는 최대 8개입니다. 캐릭터 생성 화면에서는 숨겨진 게임 맵 렌더링을 멈춥니다.
- 원본 PNG는 보관하고 배포에는 손실 없는 WebP를 사용합니다. 모션 프레임 크기를 유지하며 투명도와 보이는 RGB 값을 비교 검증했습니다.
- 같은 로컬 Chrome 조건에서 첫 화면의 동일 출처 자산 전송량은 **46,057,904 → 3,701,306바이트, 약 92% 감소**했습니다. 시간·LCP 측정값은 아니며, 실제 서비스 속도는 네트워크와 기기에 따라 달라집니다. 검증 기록: `docs/vercel-validation.json`.

원본 이미지를 수정했다면 아래 유지관리 명령으로 썸네일과 배포 자산을 다시 만들고, 변경된 이미지·레지스트리·매핑을 함께 커밋하세요. Vercel 빌드에서는 Python을 실행하지 않으며 이미 생성된 자산을 검증해 사용합니다.

```bash
python -m pip install Pillow
npm run optimize:assets
npm run build
```

원본과 배포 매핑이 어긋나면 빌드가 중단되므로, 오래된 배포 이미지가 조용히 반영되는 일을 방지합니다. 개발 서버와 단일 오프라인 HTML에서는 원본 PNG를 사용합니다.

JSON 원본 해시는 줄바꿈을 LF로 통일해 계산하므로 Windows와 Linux에서 동일합니다. `npm test`는 CRLF/LF 호환성과 실제 JSON 내용 변경 차단, 이미지 바이트 해시 유지도 검사합니다.

## 포함된 기능

- **이름 등록과 온라인 점수**: 입학할 이름을 2~12자로 등록하고, 엔딩에서 점수를 저장합니다. 완주한 모험별 상위 20개 기록을 볼 수 있으며 같은 이름도 사용할 수 있습니다.
- 모험별 무작위 등록 토큰, 새로고침 후 이어하기, 재전송·동시 제출 시 중복 등록 방지.

- **16:9 캐릭터 생성 창**: 측면 숲 배경, 왼쪽 그루터기 미리보기, 오른쪽 설정 스크롤.
- **1,200가지 외형 조합**: 남녀 2종 × 피부 12색 × 머리 10색 × 의상 5색.
- 남녀 각각 **44프레임**의 4방향 대기·걷기와 마법 모션.
- 피부색별 눈 깜빡임과 좌우 측면 소재 경계 보정.
- NPC 4명의 큰 대화 일러스트, 성격별 대사와 추가 질문.
- 양장본 스타일의 인물·수호자·몬스터 도감.
- 숲길 몬스터 3종의 추격·공격 예고·복귀와 필드 마법 공격.
- 원소 상성 기반 수호자 전투, 의뢰, 상점, 물약, 경험치와 엔딩.
- 브라우저 로컬 저장과 이어하기, 이전 저장 데이터의 외형 기본값 호환.

## 조작

| 입력 | 동작 |
|---|---|
| 땅 클릭 / WASD / 방향키 | 이동 |
| NPC 그림·이름 클릭 | 다가가서 대화 |
| E | 가까운 대상과 대화·조사 |
| Enter / Space | 다음 대사 |
| Q / 원소 마법 버튼 | 가까운 필드 몬스터 공격 |
| Shift | 빠르게 이동 |
| 마우스 휠 | 확대·축소 |
| 1~8 / 전투 카드 | 수호자 전투 행동 |
| Esc | 대화·메뉴 닫기 |

모바일은 화면의 이동 패드와 행동 버튼을 사용합니다. 캐릭터 생성은 모바일에서도 16:9 창 비율을 유지합니다.

## 프로젝트 구조

- `src/arcana2d.js`: 게임 진행, 입력, HUD, 대화와 전투 연결.
- `src/arcana2d-renderer.js`: Canvas 2D 렌더링과 경로 탐색, 모션 atlas 재생.
- `src/arcana-rules.js`: 독립된 전투·보상·저장 검증 규칙.
- `src/character-creator.js`, `appearance-config.js`: 캐릭터 생성과 소재 레이어 합성.
- `src/field-monsters.js`: 필드 몬스터 행동과 공격.
- `src/npc-personas.js`, `academy-codex.js`: 주민 대화와 도감.
- `public/arcana2d/`: 캐릭터, 소재별 색상 atlas, NPC, 숲 배경과 몬스터.
- `public/arcana/`: 원소 수호자 이미지.
- `public/assets/game/`: 미리 생성한 내용 해시 기반 WebP와 manifest.
- `scripts/optimize-assets.py`: 원본 이미지의 무손실 변환과 작은 선택 카드 생성.
- `scripts/game-assets-plugin.mjs`, `asset-map.json`: 빌드 시 원본 검증과 배포 URL 교체.
- `vercel.json`: Vercel 빌드·출력·캐시 설정.
- `api/academy.js`: 서버 전용 이름 등록·점수 제출·순위 조회 API.
- `src/online-records.js`: 입학 등록과 엔딩 점수·순위표 UI.
- `supabase/schema.sql`: 게임 전용 private 테이블과 제한된 RPC 함수의 스키마.
- `docs/runtime-assets.csv`: 실행 이미지·manifest의 크기와 SHA-256 목록.
- `docs/source-validation.json`: 원본 작업본에서 수행한 브라우저·소재 검증 기록.

머리·의상·피부는 베이크된 이미지 레이어이며, 외형을 선택할 때 한 번 합성한 atlas를 게임에서 재생합니다. 이미지 생성 도구는 게임 런타임에 호출하지 않습니다. 개발 시 선택지를 바꾸려면 설정 파일과 대응 이미지 자산을 함께 수정하세요.

![좌우 측면 캐릭터](docs/side-views.png)

게임 진행은 브라우저와 주소별 `localStorage`에 보관됩니다. 온라인에는 등록 이름·원소·완주 점수를 저장하며, 진행 상황 전체를 다른 기기와 동기화하지 않습니다. 웹 배포 시에는 Vite 빌드 결과를 사이트 루트에서 제공하세요.

## 온라인 기록실 설정

개발 시 `.env.example`을 `.env.local`로 복사한 뒤 프로젝트 URL과 publishable key를 설정하고 서버를 다시 실행합니다. 두 환경 변수는 `VITE_` 접두사를 붙이지 않으며 브라우저 번들에 넣지 않습니다. service-role 키는 사용하지 않습니다. Vercel 프로젝트에도 같은 두 변수를 서버 환경 변수로 등록합니다.

현재 DB는 `nova-community` 프로젝트 안의 `lumia_private` 스키마를 사용합니다. 기존 커뮤니티 테이블과 인증 설정은 변경하지 않습니다. `schema.sql`은 이미 구성한 DB에 재실행하는 스크립트가 아닌 신규 설치용 참조입니다. 변경은 별도 마이그레이션으로 적용하세요.

원본 테이블은 RLS와 권한 회수로 직접 접근을 차단합니다. 공개 RPC는 이름 등록, 해당 모험 토큰을 확인한 최종 점수 저장, 공개 상위 20개 조회만 수행합니다. DB에는 토큰 원문 대신 SHA-256을 저장합니다. 공개 데이터는 이름·원소·점수·완료 시각이며, 모험 ID와 토큰은 순위표로 반환하지 않습니다.

점수는 서버에서 `8000 + 약초 수×100 + 의뢰 완료 600 + max(0,1800-등록 후 경과 초) + max(0,600-전투 행동 수×10) - 구조 횟수×100`으로 계산하고 최저 0점을 적용합니다. 한 모험은 최초 제출 값으로 고정됩니다. 브라우저에서 보내는 완주 기록을 사용하는 참여형 순위표이며, 경쟁 게임 수준의 부정행위 검증은 포함하지 않습니다.

기존 저장 파일은 이어서 플레이할 수 있지만, 온라인 등록 없이 시작한 이전 모험은 순위에 올릴 수 없습니다. 웹에서 새 모험을 시작해 이름을 등록하세요. 단일 HTML은 오프라인으로 플레이하고 온라인 점수 등록은 제공하지 않습니다.

배포는 `promrecord1-6093s-projects` 팀의 `lumia-magic-academy` 프로젝트를 사용합니다. 기존 Git 저장소를 이 Vercel 계정에 자동 연결할 권한이 없어, 작은 배포 진입점과 `api/academy.js`를 전송하고 배포 서버에서 공개 Git 커밋을 받아 빌드합니다. `scripts/build-public-source.mjs`는 `LUMIA_SOURCE_COMMIT`에 지정한 전체 커밋 SHA만 가져와 설치·테스트·빌드합니다. 이 프로젝트의 Git 자동 배포는 연결되지 않은 상태입니다.
