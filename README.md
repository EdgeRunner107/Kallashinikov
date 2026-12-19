# KALLASHINIKOV

옐로우를 중심으로 네온 핑크와 시안을 조합한 웹 개발자 포트폴리오입니다. Next.js App Router와 React, TypeScript, Supabase PostgreSQL·Storage, dnd-kit을 사용합니다. 화면은 한국어와 영문으로 구성했습니다.

## 로컬 실행

Node.js 24와 npm을 사용해 검증했습니다. Windows PowerShell에서 스크립트 실행이 제한된 경우 `npm.cmd`로 실행할 수 있습니다.

```sh
npm ci
npm run dev
```

[로컬 홈페이지](http://127.0.0.1:3000)와 [관리자 로그인](http://127.0.0.1:3000/admin)에서 확인할 수 있습니다. 개발 서버는 루프백 주소에만 바인딩합니다.

| 환경변수 | 용도 |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | 대상 프로젝트의 HTTPS API URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | 동일 프로젝트의 publishable key |
| NEXT_PUBLIC_STORAGE_MAX_BYTES | 버킷 및 전역 한도 이하의 파일당 상한. 현재 기본값은 52428800 |
| SHOW_LOCAL_SAMPLES | 공개 프로젝트가 없을 때 기본 샘플을 표시합니다. 개발·운영 모두 `false`로 설정하면 숨깁니다. |
| ADMIN_PASSWORD | 대소문자를 구분하는 단일 비밀번호. 서버 전용 |
| ADMIN_SESSION_SECRET | 32자 이상의 무작위 세션 서명 비밀값. 서버 전용 |
| SUPABASE_SECRET_KEY | 서버에서만 사용하는 동일 프로젝트의 기존 Secret Key |

서버 전용 값에는 NEXT_PUBLIC 접두사를 붙이지 않습니다. `.env.example`에는 기존 공개 설정과 관리자 변수 두 개만 있습니다. 서버용 Supabase 키는 환경 설정에 별도로 등록합니다. 로컬 설정은 Git에서 제외한 `.env.local`에 보관합니다. 실제 프로젝트와 연결된 로컬 관리자에서 저장한 변경은 DB에 바로 반영됩니다.

## 화면과 편집

- `/`에는 메인 비주얼과 프로젝트 섹션이 있습니다. WORK는 `/#projects`로 이동합니다. `/work`에서 전체 프로젝트만 볼 수 있습니다.
- `/projects/[slug]`에서 소개, 주요 기능, 개발 과정, 미디어와 외부 링크를 표시합니다. 상세 설명과 개발 과정은 일반 문단, `# 제목`, `- 목록`, `![설명](https://...)`을 지원합니다. HTML은 실행하지 않습니다.
- `/about`과 `/contact`에서 개발자 소개, 갤러리, 연락처를 관리합니다. 확인되지 않은 이력과 연락처는 입력하지 않았습니다.
- `/admin`은 허용된 관리자만 접근할 수 있습니다. 하위 메뉴는 `projects`, `hero`, `settings`, `design`, `navigation`, `about`, `gallery`, `contact`입니다.
- `/admin/projects/new` 또는 `/admin/projects/[id]`에서 프로젝트와 미디어를 함께 편집합니다. 핸들을 끌거나 1칸, 5칸, 처음, 끝, 순번 입력으로 정렬합니다. 미디어의 소속 프로젝트를 변경하면 대상 목록 맨 뒤로 이동합니다. 저장 버튼으로 반영합니다.
- 이미지 여러 장을 이미지 추가 영역에 놓거나 직접 선택할 수 있습니다. JPG, PNG, GIF, WebP와 MP4, WebM을 지원합니다. YouTube는 일반, 단축, Shorts, Embed URL을 인식합니다. 외부 미디어의 원본 접근 권한은 외부 서비스에서 관리합니다.
- 새 파일은 선택 시 업로드합니다. 저장 후 더 이상 사용하지 않는 이전 파일을 정리합니다. 저장 전에 탭을 닫거나 업로드 확인 중 연결이 끊기면 미참조 파일이 남을 수 있습니다. 자동으로 버킷 전체를 비우는 작업은 없습니다.

## 운영 데이터와 접근 제어

신규 설치용 [7개 테이블 SQL](supabase/001_portfolio.sql)과 이전 버전 전용 [전환 SQL](supabase/upgrade/002_server_only.sql)을 구분합니다. 지정된 프로젝트에는 전환이 이미 적용되었습니다. 두 스크립트를 연달아 실행하지 마세요. 이전 버전 전환은 빈 허용 목록 확인과 의존성 검사를 통과할 때만 진행합니다. 서비스 전체를 초기화하거나 동기화하지 않습니다.

`/admin`에서 비밀번호만 입력합니다. Next.js 서버가 일치 여부를 확인한 뒤 HMAC 서명된 HttpOnly 쿠키를 발급합니다. 유효 시간은 8시간이며 로그아웃 시 브라우저에서 제거합니다. 운영 모드에서는 Secure와 SameSite=Strict를 적용합니다. 서명 비밀값 또는 비밀번호를 교체하면 이전 쿠키는 검증에 실패합니다. 5분간 연속 5회 실패 시 해당 프로세스에서 추가 시도를 제한합니다. 여러 서버나 재시작을 가로지르는 공유 제한은 아닙니다. 인터넷 공개 전에는 [OWASP 지침](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)에 맞춰 충분히 긴 비밀번호를 사용하고 배포 환경에도 로그인 요청 제한을 설정하는 것을 권장합니다.

Supabase Auth 및 별도 회원 테이블을 사용하지 않습니다. 서버는 세션을 확인한 뒤에만 관리 클라이언트를 생성합니다. 저장용 RPC는 서버 역할로만 호출할 수 있습니다. 서버용 키는 RLS를 우회할 수 있으므로 [Supabase 키 관리 지침](https://supabase.com/docs/guides/api/api-keys)에 따라 외부에 노출하지 마세요. 수정 API는 지정된 포트폴리오 RPC에만 연결되며 클라이언트가 SQL이나 테이블 이름을 지정할 수 없습니다.

공개 페이지는 별도의 익명 클라이언트로 스냅샷을 읽습니다. 관리자는 서버와 DB 양쪽에서 확인합니다. 하나의 저장 트랜잭션에서 리비전, 명시한 삭제 목록과 미디어의 이전 소속을 검증합니다. 저장 성공 시 공개 캐시를 무효화합니다. 다른 탭에서 먼저 변경한 내용을 덮어쓰지 않도록 충돌 시 저장을 거절합니다.

공개 버킷은 브랜드 이미지와 아이콘에만 사용합니다. 프로젝트 원본, 썸네일, 대표 이미지, 소개, 갤러리, 메인 배경은 비공개 버킷에 저장합니다. `/files/...`는 Range 요청을 중계하며 응답에 `private, no-store`를 설정합니다. 방문자는 현재 공개된 행에서 참조하는 파일만 다운로드할 수 있습니다. 공개 권한은 [Storage 작업별 정책](https://supabase.com/docs/guides/storage/schema/helper-functions)으로 직접 다운로드에 한정했습니다. 동일 파일을 다른 공개 콘텐츠에서도 사용 중이면 해당 참조를 통해 계속 열 수 있습니다. 파일 전송은 세션 검증 후 서버에서 지정한 버킷과 임의 경로 하나에 한정된 [서명형 TUS 업로드](https://supabase.com/docs/guides/storage/uploads/resumable-uploads)를 사용합니다. `/api/upload`는 서명을 발급할 때와 파일 크기를 확인할 때 세션을 검증합니다.

## 샘플과 공개 전 점검

공개 프로젝트가 없으면 홈페이지와 `/work`, 프로젝트 상세 화면에서 `lib/preview.json`에 포함된 기본 프로젝트 5개와 미디어 10개를 샘플로 표시합니다. 실제 프로젝트를 하나라도 공개하면 공개 목록만 표시합니다. 모두 비공개로 돌리면 기본 샘플이 다시 표시됩니다.

관리자가 임시저장하거나 비공개로 설정한 내용은 방문자에게 전달되지 않습니다. 기본 샘플은 저장소에 포함된 별도 파일이므로 DB의 임시저장 항목을 수정하거나 삭제해도 바뀌지 않습니다. 개발용 기술 스택 예시는 운영 사이트에 표시하지 않습니다.

공개하려면 각 샘플의 이미지, MP4와 썸네일, 설명을 교체하고 샘플 표시를 해제한 뒤 저장 및 공개를 선택하세요. 필요 없는 샘플은 삭제할 수 있습니다. 실제 연락처, 경력, 기술, 외부 링크는 소유자가 확인한 정보만 등록하세요. [에셋 제작 기록](docs/assets.md)에 원본과 생성 방식을 정리했습니다.

## 테스트와 배포 준비

```sh
npm run typecheck
npm run lint
npm test
npm run test:public
npm run test:cms
npm run build
```

- 공개 화면 테스트에는 Chrome과 포트 3000에서 실행 중인 개발 서버, 공개된 프로젝트가 없는 초기 상태가 필요합니다.
- CMS 테스트는 별도의 3110, 3111 포트에서 메모리 PostgreSQL과 Storage 테스트 서버를 실행합니다. 테스트용 빌드를 사용하므로 완료 후 운영 설정으로 `npm run build`를 다시 실행합니다. 외부 YouTube 플레이어와 저장소 링크 검사는 네트워크 연결을 사용합니다.
- Vercel에서는 Next.js 프리셋, 저장소 루트, 위 표의 공개 및 서버 전용 환경변수를 사용합니다. [운영 사이트](https://kallashinikov.vercel.app/)는 GitHub `main` 브랜치와 연결되어 있습니다.
- [검증 기록](docs/verification.md)에서 운영 프로젝트에 직접 수행한 작업과 로컬 검증을 구분합니다.
