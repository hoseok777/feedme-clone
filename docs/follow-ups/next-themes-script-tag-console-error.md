# 개발 모드 콘솔에 "Encountered a script tag while rendering React component" 오류가 남는다

**Symptom**: `bun run dev`로 `/`를 열면 브라우저 콘솔에 `Encountered a script tag while rendering React component. Scripts inside React components are never executed when rendering on the client.` 오류가 한 번 찍힌다. 화면과 다크모드 동작에는 영향이 없다.

**Observed evidence**: 2026-12-09, `feat/url-to-markdown` 브랜치, Next.js 16.4.5 + React 19.3.1 + `next-themes` 0.4.6, Claude 데스크톱 앱 브라우저 창의 콘솔(`read_console_messages`). `/_next/mcp`의 `get_errors`는 비어 있었다.

**Suspected cause**: `next-themes`의 `ThemeProvider`가 깜빡임 방지 인라인 스크립트를 `React.createElement("script", { dangerouslySetInnerHTML })`로 클라이언트 렌더링에서도 그린다(`node_modules/next-themes/dist/index.mjs`). React 19가 클라이언트에서 그린 `<script>`에 대해 이 경고를 낸다. 서버 HTML의 스크립트는 정상 실행되므로 기능은 유지되는 것으로 보인다(추정).

**What was tried**: 우회하지 않았다. 다크모드 전환, 시스템 기본값, 선택 저장(`localStorage.theme`)은 런타임에서 정상 동작을 확인했다.

**Proposed next step**: `next-themes` 저장소에서 React 19 script 경고 관련 이슈·릴리스를 확인하고, 수정 버전이 있으면 올린다. 없으면 `app/layout.tsx`의 `<head>`에 직접 테마 초기화 스크립트를 두는 방식으로 바꿀지 판단한다.
