import { useRef, useState } from "react";

const css = `
.car { position: absolute; inset: 0; overflow: clip; touch-action: pan-y; }
.car-track { display: flex; height: 100%; transition: transform 0.35s ease; }
.car-slide { flex: 0 0 100%; height: 100%; overflow: hidden; }
.car-slide img { width: 100%; height: 100%; object-fit: cover; display: block; }
.car-arrow { position: absolute; top: 50%; transform: translateY(-50%); width: 32px; height: 32px; border-radius: 50%; border: 1px solid #2A2A28; background: rgba(12,12,12,0.75); color: #F7F4EF; font-size: 18px; line-height: 1; cursor: pointer; opacity: 0; transition: opacity 0.2s, color 0.2s; z-index: 2; }
.car-arrow.prev { left: 10px; } .car-arrow.next { right: 10px; }
.car:hover .car-arrow, .car-arrow:focus-visible { opacity: 1; }
.car-arrow:hover { color: #D4FF00; border-color: #D4FF00; }
.car-dots { position: absolute; left: 0; right: 0; bottom: 10px; display: flex; justify-content: center; gap: 6px; z-index: 2; }
.car-dot { width: 7px; height: 7px; border-radius: 4px; border: none; background: rgba(255,255,255,0.55); box-shadow: 0 0 3px rgba(0,0,0,0.6); cursor: pointer; transition: width 0.2s, background 0.2s; }
.car-dot.on { width: 18px; background: #D4FF00; }
@media (hover: none) { .car-arrow { opacity: 1; } }
`;

export function ImageCarousel({ images, alt, imgClassName, fallback }) {
  console.log("Images:",images);
  const [index, setIndex] = useState(0);
  const startX = useRef(null);
  const swiped = useRef(false);

  const slides = images.length ? images : [fallback];
  const count = slides.length;
  const current = Math.min(index, count - 1);
  const go = (i) => setIndex((i + count) % count);

  // keep carousel buttons from also opening the product
  const press = (i) => (e) => { e.stopPropagation(); go(i); };

  const onTouchStart = (e) => { startX.current = e.touches[0].clientX; swiped.current = false; };
  const onTouchEnd = (e) => {
    if (startX.current === null || count < 2) return;
    const dx = e.changedTouches[0].clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) < 40) return;
    swiped.current = true;
    go(dx < 0 ? current + 1 : current - 1);
  };
  const onClickCapture = (e) => {
    if (swiped.current) { e.stopPropagation(); swiped.current = false; }
  };
  console.log("slides",slides)
  return (
    <div className="car" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onClickCapture={onClickCapture}>
      <style href="image-carousel" precedence="default">{css}</style>
      <div className="car-track" style={{ transform: `translateX(-${current * 100}%)` }}>
        {slides.map((src, i) => (
          <div className="car-slide" key={`${src}-${i}`}>
            <img
              className={imgClassName}
              src={`./src/assets/${src.file}`}
              alt={count > 1 ? `${alt} (${i + 1} of ${count})` : alt}
              loading="lazy"
              onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = fallback; }}
            />
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button type="button" className="car-arrow prev" aria-label="Previous image" onClick={press(current - 1)}>‹</button>
          <button type="button" className="car-arrow next" aria-label="Next image" onClick={press(current + 1)}>›</button>
          <div className="car-dots">
            {slides.map((src, i) => (
              <button type="button" key={`${src}-${i}`} className={`car-dot${i === current ? " on" : ""}`} aria-label={`Image ${i + 1}`} onClick={press(i)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
