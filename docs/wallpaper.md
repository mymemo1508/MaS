# MaS 배경 제작 기록

두 배경 모두 내장 이미지 생성 도구로 작업했습니다. 1672×941 결과물을 3840×2160으로 업스케일하고 WebP로 저장했습니다. 참고 이미지 원본과 사용자가 앱에서 올린 사진은 저장소에 포함하지 않습니다.

## [하늘과 언덕](../src/sky.webp)

[이전 배경](../src/sky.jpg)의 제작 원본에서 하늘, 구름, 언덕의 구도를 유지하며 잔디와 구름의 세부 묘사를 보강했습니다.

> Use case: precise-object-edit
> Asset type: wide 16:9 landscape desktop wallpaper, high resolution 3840 x 2160.
> Image 1 is the edit target. Restore and upscale this exact wallpaper for a large high-density monitor. Keep the framing, the contours of both gently sloping hills, the positions and sizes of all the clouds, the open blue sky, the subtle upper right sunlight, and vivid natural colors as close to the source as possible. Change only resolution and fine detail. Resolve individual fresh fine blades of grass at the bottom, preserve soft yet detailed billowing clouds, make the clear azure sky a pristine smooth gradient. Keep the calm, crisp photographic quality. No new objects, no design changes, no oversharpening halos, no texture in the sky, no lettering, no UI, no logos, no watermark. Full bleed.

## [비눗방울](../src/bubbles.webp)

사용자가 제공한 이미지의 푸른색과 연두색, 투명한 비눗방울과 물결을 참고했습니다.

> Use case: stylized-concept
> Asset type: full-bleed 16:9 landscape desktop wallpaper, high resolution 3840 x 2160.
> Image 1 is the style and color reference. Create an original companion wallpaper in this same airy early-2000s Frutiger Aero style. Luminous clear azure-blue, aqua, and spring lime-green gradients, with a handful of floating transparent soap bubbles, finely defined glasslike edges and soft pearlescent rainbow refractions. Echo the scale and simplicity of the reference: two huge cropped bubble arcs near the outer edges, a few distinct round bubbles in varying sizes, delicate concentric ripples sweeping in from the lower right like liquid glass. Blue dominates the upper left behind a white board title, soft lime light near the lower left and upper right. Keep some beautiful bubbles and highlights visible near the outer sides and bottom edge even with a dashboard covering the middle. Smooth, bright, optimistic, very clean and glossy, spacious, crisp high quality optical rendering. No text or UI, no brands or watermarks, no solid objects, no horizon, no scenery, no starbursts or speckled particles.

## 이전 배경 생성 프롬프트

Use case: photorealistic-natural
Asset type: wide 16:9 fullscreen desktop wallpaper for the background of a calm, crisp Korean productivity app. No UI.
Create an original very clean and beautifully optimistic early-2000s Frutiger Aero nature wallpaper with a luminous clear azure-blue sky and a pair of soft, overlapping, vivid fresh green grass hills. A very simple landscape dominated by blue sky. Gently curving hilltop starts at about 67 percent of image height on the left, dips to 80 percent near the middle and rises again on the right. Sunlit fine real grass texture across the bottom. Bright spring sky, deep cerulean and ocean blue at the top transitioning to bright turquoise sky blue then pale cyan around the horizon, with a few wonderful soft billowing fluffy white cumulus clouds over the middle left and right, scattered small delicate wisps higher up. Upper quarter has plenty of uninterrupted rich blue sky and only a few small wispy clouds, especially keep upper left clear blue. One glow of diffused sunlight towards the upper right corner, very subtle. Premium pristine, simple, spacious, ultra crisp, highly realistic photography, rich glossy aqua/green cheerful nostalgic colors. Full bleed. NO windows, lettering, interface, icons, typography, logos, people, objects, flowers, buildings, trees, roads, fences, mountains, rivers, watermarks, bubbles or lens flare.
