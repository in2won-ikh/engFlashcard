# 영어 단어 플래시카드

개인용 영어 단어 플래시카드 웹앱. 요구사항은 `PRD.md`, 작업 규칙은 `CLAUDE.md` 참고.

## 시작하기

1. `.env.example`을 복사해 `.env.local`을 만들고 `MONGODB_URI`를 채운다.
2. 명령어

```bash
npm install
npm run vocab   # data/vocabulary.xlsx → data/words.json
npm run dev     # http://localhost:3000
```
