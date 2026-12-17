# KALLASHINIKOV

서울 야경을 배경으로 한 웹 개발자 포트폴리오입니다. Next.js App Router와 React, TypeScript, Supabase Auth·PostgreSQL·Storage, dnd-kit을 사용합니다. 화면은 한국어와 영문으로 구성했습니다.

## 로컬 실행

Node.js 24와 npm을 사용해 검증했습니다. Windows PowerShell에서 스크립트 실행이 제한된 경우 `npm.cmd`로 실행할 수 있습니다.

```sh
npm ci
npm run dev
```

[로컬 홈페이지](http://127.0.0.1:3000)와 [관리자 로그인](http://127.0.0.1:3000/admin/login)에서 확인할 수 있습니다. 개발 서버는 루프백 주소에만 바인딩합니다.

| 환경변수 | 용도 |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | 대상 프로젝트의 HTTPS API URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | 동일 프로젝트의 publishable key |
| NEXT_PUBLIC_STORAGE_MAX_BYTES | 버킷 및 전역 한도 이하의 파일당 상한. 현재 기본값은 52428800 |
| SHOW_LOCAL_SAMPLES | 개발 중 공개 프로젝트가 없을 때 로컬 예시를 감추려면 false |

로컬 설정은 Git에서 제외한 `.env.local`에 보관합니다. 서비스 역할 키가 필요하지 않습니다. 실제 프로젝트와 연결된 로컬 관리자에서 저장한 변경은 DB에 바로 반영됩니다.

## 화면과 편집

- `/`에는 메인 비주얼과 프로젝트 섹션이 있습니다. WORK는 `/#projects`로 이동합니다. `/work`에서 전체 프로젝트만 볼 수 있습니다.
- `/projects/[slug]`에서 소개, 주요 기능, 개발 과정, 미디어와 외부 링크를 표시합니다. 상세 설명과 개발 과정은 일반 문단, `# 제목`, `- 목록`, `![설명](https://...)`을 지원합니다. HTML은 실행하지 않습니다.
- `/about`과 `/contact`에서 개발자 소개, 갤러리, 연락처를 관리합니다. 확인되지 않은 이력과 연락처는 입력하지 않았습니다.
- `/admin`은 허용된 관리자만 접근할 수 있습니다. 하위 메뉴는 `projects`, `hero`, `settings`, `design`, `navigation`, `about`, `gallery`, `contact`입니다.
- `/admin/projects/new` 또는 `/admin/projects/[id]`에서 프로젝트와 미디어를 함께 편집합니다. 핸들을 끌거나 1칸, 5칸, 처음, 끝, 순번 입력으로 정렬합니다. 미디어의 소속 프로젝트를 변경하면 대상 목록 맨 뒤로 이동합니다. 저장 버튼으로 반영합니다.
- 이미지 여러 장을 이미지 추가 영역에 놓거나 직접 선택할 수 있습니다. JPG, PNG, GIF, WebP와 MP4, WebM을 지원합니다. YouTube는 일반, 단축, Shorts, Embed URL을 인식합니다. 외부 미디어의 원본 접근 권한은 외부 서비스에서 관리합니다.
- 새 파일은 선택 시 업로드합니다. 저장 후 더 이상 사용하지 않는 이전 파일을 정리합니다. 저장 전에 탭을 닫거나 업로드 확인 중 연결이 끊기면 미참조 파일이 남을 수 있습니다. 자동으로 버킷 전체를 비우는 작업은 없습니다.

## 운영 데이터와 접근 제어

지정된 프로젝트에 [전용 SQL](supabase/001_portfolio.sql)을 한 번 적용했습니다. 재실행하지 마세요. [메타데이터 비교 쿼리](supabase/audit.sql)는 기존 객체를 읽기 전용으로 대조합니다. Supabase 전체 마이그레이션 동기화나 초기화를 사용하지 않습니다.

모든 전용 테이블은 RLS를 사용합니다. 활성 관리자는 Auth의 UUID가 `ksh_portfolio_admin_users.user_id`와 일치하고 role이 admin인 사용자입니다. 기존 Auth 계정에 제약조건 트리거를 추가하지 않도록 UUID는 함수에서 비교합니다. 허용 목록은 클라이언트에 읽기·쓰기 권한을 주지 않습니다. 회원가입 페이지가 없습니다. 최초 지정에는 소유자가 확인한 기존 계정 UUID가 필요합니다. 비밀번호 변경은 해당 Auth 계정을 공유하는 서비스에도 적용됩니다.

공개 페이지는 별도의 익명 클라이언트로 스냅샷을 읽습니다. 관리자는 서버와 DB 양쪽에서 확인합니다. 하나의 저장 트랜잭션에서 리비전, 명시한 삭제 목록과 미디어의 이전 소속을 검증합니다. 저장 성공 시 공개 캐시를 무효화합니다. 다른 탭에서 먼저 변경한 내용을 덮어쓰지 않도록 충돌 시 저장을 거절합니다.

공개 버킷은 브랜드 이미지와 아이콘에만 사용합니다. 프로젝트 원본, 썸네일, 대표 이미지, 소개, 갤러리, 메인 배경은 비공개 버킷에 저장합니다. `/files/...`는 Range 요청을 중계하며 응답에 `private, no-store`를 설정합니다. 방문자는 현재 공개된 행에서 참조하는 파일만 다운로드할 수 있습니다. 공개 권한은 [Storage 작업별 정책](https://supabase.com/docs/guides/storage/schema/helper-functions)으로 직접 다운로드에 한정했습니다. 동일 파일을 다른 공개 콘텐츠에서도 사용 중이면 해당 참조를 통해 계속 열 수 있습니다. 파일은 [TUS 전송](https://supabase.com/docs/guides/storage/uploads/resumable-uploads)으로 업로드합니다.

## 샘플과 공개 전 점검

다섯 프로젝트는 DB에 draft로 등록했습니다. 개발 중 공개 프로젝트가 없으면 `lib/preview.json`과 합성 미디어를 로컬에서 표시합니다. 이때 노출되는 예시는 관리자의 비공개 데이터를 읽지 않습니다. 실제 공개 화면은 `npm run build`와 `npm start`로 확인할 수 있습니다.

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
- CMS 테스트는 별도의 3110, 3111 포트에서 메모리 PostgreSQL과 Auth·Storage 모의 서버를 실행합니다. 테스트용 빌드를 사용하므로 완료 후 운영 설정으로 `npm run build`를 다시 실행합니다. 외부 YouTube 플레이어와 저장소 링크 검사는 네트워크 연결을 사용합니다.
- Vercel에서는 Next.js 프리셋, 저장소 루트, 운영용 Supabase URL 및 공개 키를 사용합니다. 별도의 상시 서버가 필요하지 않습니다. 실제 배포를 진행하지 않았습니다.
- [검증 기록](docs/verification.md)에서 운영 프로젝트에 직접 수행한 작업과 로컬 검증을 구분합니다.
