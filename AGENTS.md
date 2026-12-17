# Vanilla JavaScript + Vite 작업 규칙

코드 작업을 시작하기 전에 이 문서를 확인하세요.

1. HTML, CSS, JavaScript는 각각 별도 파일에 작성합니다.
2. 프로젝트 루트에는 `index.html`과 `vite.config.js` 등의 설정 파일을 두고, 애플리케이션 CSS와 JavaScript는 `src/`에 작성합니다.
3. HTML에서 JavaScript 진입 파일을 `<script type="module" src="/src/main.js"></script>`로 연결합니다. CSS는 진입 파일에서 `import './style.css'`로 불러와 Vite 빌드에 포함합니다.
4. 외부 JavaScript 라이브러리는 `npm install`로 설치하고 모듈로 import합니다. CDN은 사용하지 않습니다.
5. 기존 파일과 설정을 먼저 확인하고 필요한 부분만 수정합니다.

## 빌드 및 Netlify 배포

Vite 기본 진입점인 루트의 `index.html`과 기본 출력 폴더인 `dist`를 사용합니다.

- Build command는 `npm run build`로 지정합니다.
- Publish directory는 `dist`로 지정합니다.
