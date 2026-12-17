# 에셋 제작 기록

내장 이미지 생성 도구로 아래 두 이미지를 제작했습니다. 시안에 있는 사이트 전체를 이미지로 삽입하지 않았습니다.

## 서울 야경

`public/seoul.webp`

> Use case: stylized-concept. A single ultra-wide 3:1 panoramic image, cinematic photorealistic cyberpunk Seoul at night as a clean website background. Composition precise: left 30% pitch black fading gradually through distant faint rooftops at left into a dazzling high-contrast skyline over the Han river. Namsan ridge with luminous pink and white N Seoul Tower at 54% horizontal, entire spire visible. An arched hot-pink lit bridge across the bottom third, bright neon fuchsia pink light reflections in water. Across right half, a large transparent floating electric cyan glass hologram display in perspective above the buildings, showing enormous bright glowing cyan curly code braces "{ }" at 76% horizontal and a smaller floating </> panel nearby at 64%. Razor sharp grids, microscopic HUD details. On the very right edge near camera dark high-rise buildings outlined in strong hot pink neon, with a bold vertical hot pink light sign in Korean "서울". Deep inky navy black shadows, pops of bright cyan and magenta lights. Dense intricate futuristic urban details, premium sharp focus, rain-slick streets, no people. Maximize contrast. No website text, no typography beyond specified symbols and sign, no frames, no layout, no UI buttons, no watermark. Full bleed panorama.

## 무대와 조명

한 장의 그리드에 생성한 네 영역을 각각 WebP로 내보냈습니다. 경로는 `public/samples/led.webp`, `concert.webp`, `console.webp`, `lights.webp`입니다.

> A contact sheet asset for web development, 16:9 landscape canvas. An exact 2-column x 2-row grid of FOUR separate rectangular full-bleed different photographs, all quadrants equal, no space, no border, aligned precisely. They are neon cyberpunk event production photography, professional wide-angle interiors with rich true blacks and vibrant electric pink, aqua blue and cyan, sharp details. No logos, no text labels, no writing, no UI overlays or player controls. TOP LEFT photograph: a very wide huge wraparound modular LED video wall in a dark indoor event venue, displaying brilliant flowing magenta and cyan abstract waves of LED pixels, mirrored in the glossy floor, diagonal view. TOP RIGHT photograph: wide shot of concert stage, massive magenta graphic LED wall, lots of dazzling pink and blue spotlights, cheering audience silhouettes. BOTTOM LEFT photograph: close detail professional digital lighting console with 2 monitors featuring grids of tiny colored controls, rows of faders and buttons in a dark backstage control booth with glowing pink strip lights, angled view. BOTTOM RIGHT photograph: symmetrical empty black studio stage lit by 8 converging powerful magenta and cyan spotlights, glowing beams cutting through haze and reflected on the polished stage floor.

## 합성 예시

- `public/samples/sheet.webp`, `report.webp`, `chart.webp`, `dashboard.webp`는 가상 숫자로 그린 스프레드시트와 지표 화면입니다.
- `stream.webp`, `score.webp`는 가상 팀의 중계 화면입니다.
- `chart.mp4`, `concert.mp4`, `lights.mp4`, `score.mp4`는 각각 데이터 처리, LED 전환, 조명, 점수 변화를 설명하는 짧은 무음 그래픽 예시입니다. 실제 현장 영상이 아닙니다.
- 웹폰트는 패키지에 포함된 Pretendard, Anton, Orbitron, Rajdhani, JetBrains Mono를 로컬에서 제공합니다. 모두 SIL Open Font License를 사용합니다. 아이콘은 lucide-react 패키지를 사용합니다.
