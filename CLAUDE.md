# CLAUDE.md

개인용 영어 단어 플래시카드 웹앱이다. 요구사항 전체는 `PRD.md`에 있으니, 작업 전에 반드시 읽는다.

## 핵심 원칙

- **단순하게 유지한다.** PRD에 없는 기능, 추상화, 라이브러리를 임의로 추가하지 않는다. 필요해 보이면 먼저 사용자에게 묻는다.
- 사용자는 바이브코딩을 배우는 중이다. 변경 후에는 무엇을 왜 바꿨는지 한국어로 짧게 설명한다.
- 화면 문구, 코드 주석, 커밋 메시지는 한국어로 쓴다. 변수명과 함수명은 영어로 쓴다.

## 기술 스택

Next.js (App Router) + TypeScript + Tailwind CSS, MongoDB Atlas(공식 `mongodb` 드라이버), Vercel 배포.
Mongoose, 상태관리 라이브러리(Redux 등), UI 컴포넌트 라이브러리는 쓰지 않는다.

## 폴더 구조 (목표)

```
app/
  page.tsx              # 플래시카드 화면
  api/progress/route.ts # GET: 전체 학습 기록
  api/review/route.ts   # POST: ✓/? 결과 반영
lib/
  config.ts             # 가중치 상수 (초깃값 1, ×0.5, ×2, 하한 0.1, 상한 4)
  mongodb.ts            # MongoDB 클라이언트 (재사용 캐싱)
  pick.ts               # 가중치 기반 다음 카드 선택
data/
  vocabulary.xlsx       # 단어 원본 (사용자 편집)
  words.json            # 생성 파일 (직접 편집 금지)
scripts/
  convert-vocab.ts      # xlsx → words.json
```

## 명령어

```bash
npm run dev     # 로컬 개발 서버
npm run build   # 프로덕션 빌드 (push 전에 통과 확인)
npm run lint
npm run vocab   # data/vocabulary.xlsx → data/words.json 변환
```

## 반드시 지킬 규칙

### 비밀 정보
- `MONGODB_URI`는 **절대** 코드나 커밋에 포함하지 않는다. `.env.local`(로컬)과 Vercel 환경변수에만 둔다.
- `.gitignore`에 `.env*.local`이 포함되어 있는지 확인한다. `.env.example`에는 변수 이름만 적는다.
- MongoDB 접속은 서버 코드(`app/api/**`, `lib/mongodb.ts`)에서만 한다. 클라이언트 컴포넌트에서 `lib/mongodb.ts`를 import하지 않는다.

### MongoDB 연결
- 서버리스 환경이므로 `MongoClient`는 모듈 전역(개발 모드에서는 `globalThis`)에 캐싱해 재사용한다. 요청마다 새 연결을 만들지 않는다.

### 데이터
- `data/words.json`은 직접 수정하지 않는다. 항상 `npm run vocab`으로 다시 생성한다.
- 학습 기록의 키는 `words.json`의 `id`(소문자, trim, 연속 공백 정리)다. 변환 규칙을 바꾸면 기존 기록과 연결이 끊기므로 바꾸지 않는다.
- 가중치 계산은 서버(`/api/review`)에서만 한다. 상수는 `lib/config.ts` 한 곳에서만 정의한다.

## 단어 리스트 갱신 작업

사용자가 "단어 업데이트", "예문 채워줘" 같은 요청을 하면 다음 순서로 진행한다.

1. `data/vocabulary.xlsx`를 읽는다 (첫 번째 시트, 머리글 없음, A=영어, B=한글 뜻, C=예문).
2. **C열이 빈 행만** 예문을 채운다. 이미 값이 있는 셀은 절대 수정하지 않는다. A·B열도 수정하지 않는다.
3. 예문 형식은 `영어 문장` + 줄바꿈(`\n`) + `한글 번역`, 셀 하나에 넣는다. 작성 기준은 PRD 7절을 따른다.
4. 원본 서식이 깨지지 않도록 `exceljs`로 해당 셀만 수정해 저장한다.
5. `npm run vocab`을 실행하고, 경고(중복 등)가 있으면 사용자에게 알린다.
6. 새로 채운 예문 목록을 사용자에게 보여 주고 확인을 받은 뒤 커밋한다.

A열에 오타나 어색한 표현이 의심되면 고치지 말고 사용자에게 알린다.

## 작업 방식

- 큰 기능은 PRD 10절 완료 기준을 하나씩 충족하는 작은 단위로 나눠 구현한다.
- push 전에 `npm run build`와 `npm run lint`가 통과하는지 확인한다.
- UI를 바꾼 경우 휴대폰 폭(약 375px)과 PC 폭 모두에서 확인한다.
- 사용자가 요청하지 않으면 push하지 않는다.
