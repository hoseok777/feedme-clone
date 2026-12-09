# 웹 페이지 본문 추출

## Decisions

- 본문 추출은 defuddle 라이브러리로 한다. 서버에서 `defuddle/node`에 DOM 구현(현재 `linkedom`)을 붙여 Markdown으로 변환한다.
- 페이지 HTML은 서버가 일반 브라우저 User-Agent로 가져온다. 브라우저에서 직접 가져오지 않는다.
- HTTP 4xx·5xx 응답은 defuddle에 넘기기 전에 걸러 "가져오기 실패"로 처리한다. 추출 결과가 비면 "본문 없음"으로 처리한다.

## Boundaries

- 서버는 받은 HTML만 다룬다. JavaScript로 그려지는 페이지(SPA)의 렌더링 후 추출, 로그인·유료 페이지는 다루지 않는다.

## Why

defuddle은 사용자가 필수로 지정한 라이브러리다. 다른 출처의 HTML을 브라우저에서 가져오면 CORS에 막히므로 서버가 가져와야 한다. 403 같은 오류 응답 본문을 linkedom으로 파싱하면 defuddle이 예외 로그를 남기는 것을 확인했기 때문에(defuddle 0.19.13, linkedom 0.18.15) HTTP 오류는 추출 전에 거른다.

## Reconsider when

- 사용자가 defuddle 필수 조건을 풀거나, SPA 페이지 추출이 요구 사항이 될 때

## Still-rejected alternatives

- defuddle.md 호스팅 API(`https://defuddle.md/<url>`) — 라이브러리 사용이 요구 사항이고, 무료 한도를 넘으면 유료 키가 필요하다.
