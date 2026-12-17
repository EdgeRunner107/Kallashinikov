# 에셋 제작 기록

내장 이미지 생성 도구로 오리지널 개발자 캐릭터와 서울 도시 배경, 무대 에셋을 제작했습니다. 시안에 있는 사이트 전체를 이미지로 삽입하지 않았습니다.

## 옐로우 테마의 메인 비주얼

`public/neon-city.webp`를 홈페이지와 관리자 접속 화면에 사용합니다. 문자, 메뉴, 버튼, 애니메이션은 웹 컴포넌트에서 구현합니다.

> Use case: stylized-concept. Create one ultra-wide 3:1 panoramic, full bleed cinematic hand-drawn Japanese anime key visual for a web developer's portfolio. Pure background art, NO website layout, no headlines or brand words, no buttons, no watermarks. Hero composition for a wide horizontal crop: LEFT 40 percent almost solid inky black and extremely dark shadowed urban silhouettes, a few faint fine yellow graphic streaks along the bottom only, to leave space for HTML. RIGHT 60 percent intensely detailed spectacular neon futuristic Seoul coding district at night. The hero subject is an entirely original young adult woman software engineer drawn in very high quality sharp graphic anime cel-shaded illustration, in the foreground on the right at 74% horizontal. Show head, shoulders, upper torso large, her entire face fits clearly in the canvas. Facing toward LEFT in 3/4 profile with her focused eyes looking down and left, elegant angular features, strong charming expression, amber eyes, a windswept short choppy black bob with striking neon yellow streaks, two tiny chrome hair clips, small tech earpiece, oversized electric lemon-yellow technical high-collar jacket with black accents. Her face is rim lit with vivid hot pink at the far right and pale cyan light from the left. Near her to the left at 58% horizontal, floating translucent cyan developer terminal panels in perspective with large glowing code symbols </> and { } reflecting onto her face. In the distance electric magenta, acid yellow, cyan signs and clusters of high rise city lights, futuristic Namsan Tower, dynamic building perspective with cable lines, holographic traffic, wet rooftops. Vivid gold-yellow with saturated hot pink accents amidst deep ink-black shadows. Intricate ink outlines, high contrast, striking deliberate graphic shapes, rich hand-drawn detail, restrained halftone and digital glitch accents. No other people. No characters or logos from any existing franchise. No gun. No text besides code symbols. Wide banner art, edge to edge.

## 이전 버전의 서울 야경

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
