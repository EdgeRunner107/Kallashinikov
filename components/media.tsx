"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Image as Picture,
  Video,
  X,
  ZoomIn,
  ZoomOut,
  Play,
  ExternalLink,
} from "lucide-react";
import { type Media, type Project, num } from "@/lib/model";
export function Photo({
  src,
  alt = "",
  eager = false,
  fit = "cover",
  sizes = "(max-width: 720px) 94vw, 38vw",
}: {
  src: string;
  alt?: string;
  eager?: boolean;
  fit?: CSSProperties["objectFit"];
  sizes?: string;
}) {
  return src ? (
    <Image
      alt={alt}
      src={src}
      fill
      sizes={sizes}
      style={{ objectFit: fit }}
      unoptimized={!src.startsWith("/samples/") && src !== "/seoul.webp"}
      priority={eager}
      draggable={false}
    />
  ) : null;
}
function YoutubeThumb({ item }: { item: Media }) {
  const [level, set] = useState(0);
  const src =
    "https://i.ytimg.com/vi/" +
    item.youtube_id +
    "/" +
    ["maxresdefault", "sddefault", "hqdefault"][level] +
    ".jpg";
  return level < 3 ? (
    <Image
      src={src}
      alt={item.title}
      fill
      style={{ objectFit: item.object_fit }}
      unoptimized
      draggable={false}
      onLoad={(e) => {
        if (e.currentTarget.naturalWidth <= 120) set(level + 1);
      }}
      onError={() => set(level + 1)}
    />
  ) : (
    <span>YouTube</span>
  );
}
export function Thumb({ item: m }: { item: Media }) {
  const source = m.file_path || m.external_url;
  return m.thumbnail_path || m.media_type === "image" ? (
    <Photo
      src={m.thumbnail_path || source}
      alt={m.alt_text || m.title}
      fit={m.object_fit}
    />
  ) : m.media_type === "youtube" ? (
    <YoutubeThumb key={m.youtube_id} item={m} />
  ) : source ? (
    <video
      muted
      playsInline
      preload="metadata"
      src={source + "#t=0.1"}
      style={{ objectFit: m.object_fit }}
    />
  ) : null;
}
function Player({
  items,
  start,
  close,
}: {
  items: Media[];
  start: number;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    touch = useRef(0);
  const [index, set] = useState(start),
    [zoom, scale] = useState(1);
  const m = items[index],
    src = m.file_path || m.external_url;
  const step = (dir: number) => {
    scale(1);
    set((i) => (i + dir + items.length) % items.length);
  };
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      modal.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-label={m.title || "미디어 보기"}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 55 && zoom === 1) step(dx > 0 ? -1 : 1);
      }}
    >
      <div className="viewerBar">
        <strong>
          {num(index + 1)} / {num(items.length)}
        </strong>
        {m.media_type === "image" && (
          <>
            <button
              aria-label="축소"
              onClick={() => scale(Math.max(1, zoom - 0.5))}
            >
              <ZoomOut />
            </button>
            {zoom * 100}%
            <button
              aria-label="확대"
              onClick={() => scale(Math.min(5, zoom + 0.5))}
            >
              <ZoomIn />
            </button>
          </>
        )}
        <button aria-label="닫기" onClick={close}>
          <X />
        </button>
      </div>
      {items.length > 1 && (
        <>
          <button
            className="prev"
            aria-label="이전 미디어"
            onClick={() => step(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="next"
            aria-label="다음 미디어"
            onClick={() => step(1)}
          >
            <ChevronRight />
          </button>
        </>
      )}
      <div
        className="screen"
        key={m.id}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {m.media_type === "image" ? (
          <div
            className="zoom"
            style={{ width: zoom * 100 + "%", height: zoom * 100 + "%" }}
            onDoubleClick={() => scale(zoom > 1 ? 1 : 2)}
          >
            <Image
              fill
              sizes="100vw"
              style={{ objectFit: "contain" }}
              unoptimized
              src={src}
              alt={m.alt_text || m.title}
            />
          </div>
        ) : m.media_type === "youtube" ? (
          <iframe
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            title={m.title || "YouTube"}
            src={
              "https://www.youtube-nocookie.com/embed/" +
              m.youtube_id +
              "?autoplay=1&rel=0"
            }
            allowFullScreen
          />
        ) : (
          <video
            controls
            autoPlay
            playsInline
            src={src}
            poster={m.thumbnail_path || undefined}
          />
        )}
      </div>
      <div className="caption">
        <b>{m.title}</b> {m.description}
        {m.media_type === "youtube" && (
          <a
            href={"https://youtu.be/" + m.youtube_id}
            target="_blank"
            rel="noopener noreferrer"
          >
            YouTube에서 열기 <ExternalLink size={16} />
          </a>
        )}
      </div>
    </dialog>
  );
}
export function Gallery({
  items,
  layout = "auto",
  full = false,
}: {
  items: Media[];
  layout?: Project["layout_type"];
  full?: boolean;
}) {
  const [active, show] = useState(-1),
    [pos, scroll] = useState(0);
  const row = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, left: 0, on: false, moved: false });
  const cols = Math.min(items.length, Number(layout) || 3);
  const slide = items.length > cols || layout === "slide";
  function jump(dir: number) {
    const el = row.current!;
    const step =
      el.children[1]?.getBoundingClientRect().left -
      el.children[0].getBoundingClientRect().left;
    el.scrollBy({
      left: dir * (step || el.clientWidth),
      behavior:
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        el.closest(".still")
          ? "instant"
          : "smooth",
    });
  }
  if (!items.length) return null;
  return (
    <div
      className={
        "gallery " +
        (slide ? "slide " : "") +
        (full ? "full " : "") +
        (cols === 1 ? "single" : "")
      }
      style={{ "--cols": cols } as CSSProperties}
    >
      <div
        ref={row}
        className="rail"
        onScroll={(e) => {
          const el = e.currentTarget;
          const step =
            el.children[1]?.getBoundingClientRect().left -
            el.children[0].getBoundingClientRect().left;
          scroll(Math.round(el.scrollLeft / (step || el.clientWidth)));
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") return;
          drag.current = {
            x: e.clientX,
            left: e.currentTarget.scrollLeft,
            on: true,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d.on || !e.buttons || Math.abs(d.x - e.clientX) < 6) return;
          d.moved = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.style.scrollSnapType = "none";
          e.currentTarget.scrollLeft = d.left + d.x - e.clientX;
        }}
        onLostPointerCapture={(e) => {
          drag.current.on = false;
          e.currentTarget.style.scrollSnapType = "";
        }}
        onPointerUp={(e) => {
          drag.current.on = false;
          e.currentTarget.style.scrollSnapType = "";
          setTimeout(() => (drag.current.moved = false), 50);
        }}
      >
        {items.map((m, i) => (
          <button
            key={m.id}
            className="hud"
            style={{ aspectRatio: m.aspect_ratio }}
            onClick={() => {
              if (!drag.current.moved) show(i);
            }}
            aria-label={
              (m.title || "미디어 " + (i + 1)) +
              (m.media_type === "image" ? " 확대" : " 재생")
            }
          >
            <span className="visual">
              <Thumb item={m} />
            </span>
            <span className="kind">
              {m.media_type === "image" ? <Picture /> : <Video />}
            </span>
            {m.media_type !== "image" && (
              <span className="play">
                <svg viewBox="0 0 60 68">
                  <path
                    d="M30 2 58 18V50L30 66 2 50V18Z"
                    fill="#130313db"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  />
                </svg>
                <Play fill="white" strokeWidth={1} />
              </span>
            )}
          </button>
        ))}
      </div>
      {!full && items.length > 1 && (
        <div className="controls">
          <button onClick={() => jump(-1)} aria-label="카드 왼쪽">
            <ChevronLeft />
          </button>
          <span>
            {num(pos + 1)} / {num(items.length)}
          </span>
          <button onClick={() => jump(1)} aria-label="카드 오른쪽">
            <ChevronRight />
          </button>
        </div>
      )}
      {active >= 0 && items[active] && (
        <Player items={items} start={active} close={() => show(-1)} />
      )}
    </div>
  );
}
