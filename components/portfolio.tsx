"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, type CSSProperties } from "react";
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  CodeXml,
  Menu,
  X,
  Mail,
  Phone,
  Copy,
  Check,
  Globe,
  MessageCircle,
  AtSign,
  Video,
  GitBranch,
} from "lucide-react";
import { type Site, type Project, type Media, num, https } from "@/lib/model";
import { Gallery, Photo } from "./media";

import {
  CyberButton,
  CyberIconButton,
  CyberSectionTitle,
  CyberCounter,
} from "./cyber";
export function Brand({ settings: s }: { settings?: Site["settings"] }) {
  return (
    <Link href="/" className="brand">
      {s?.logo_path ? (
        <span className="customLogo">
          <Photo src={s.logo_path} fit="contain" alt={s.site_name} />
        </span>
      ) : (
        <CodeXml />
      )}
      <b>{s?.logo_text || "KALLASHINIKOV"}</b>
    </Link>
  );
}
function Header({ site, path }: { site: Site; path: string }) {
  const [open, toggle] = useState(false),
    [sticky, stick] = useState(false);
  useEffect(() => {
    const onScroll = () => stick(scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className={(open ? "open " : "") + (sticky ? "sticky" : "")}>
      <div className="bar">
        <Brand settings={site.settings} />
        <CyberIconButton
          className="menu"
          aria-expanded={open}
          aria-label="메뉴"
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </CyberIconButton>
        <nav>
          {site.navigation
            .filter((v) => v.is_visible)
            .map((v) => (
              <Link
                key={v.id}
                href={v.href}
                onClick={() => toggle(false)}
                target={v.open_new_tab ? "_blank" : undefined}
                rel="noopener noreferrer"
                className={
                  v.href === "/" + path ||
                  (["/#projects", "/work"].includes(v.href) &&
                    (!path || path === "work" || path.startsWith("projects/")))
                    ? "active"
                    : ""
                }
              >
                {v.label}
              </Link>
            ))}
        </nav>
      </div>
    </header>
  );
}
function Hero({ hero: h }: { hero: Site["settings"]["hero_settings"] }) {
  const [mobile, set] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(max-width: 720px)"),
      update = () => set(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const src = (mobile && h.mobile) || h.desktop;
  return (
    <section
      className={"hero " + h.align}
      style={
        {
          "--mobile-pos":
            h.position === "center center" && !h.mobile
              ? "77% center"
              : h.position,
          "--position": h.position,
          "--dim": h.darkness / 100,
        } as CSSProperties
      }
    >
      <div className="city">
        {/\.(mp4|webm)($|\?)/i.test(src) ? (
          <video
            muted
            autoPlay
            playsInline
            loop
            poster={h.poster || undefined}
            src={src}
          />
        ) : (
          <Photo src={src} eager sizes="100vw" />
        )}
      </div>
      <div className="heroInner">
        <div className="eyebrow">{h.eyebrow}</div>
        <h1>
          {[h.top, h.bottom].map((t, i) => (
            <span
              key={i}
              data-text={t}
              style={
                {
                  "--shrink": Math.min(1, 9 / Math.max(t.length, 1)),
                } as CSSProperties
              }
            >
              {t}
            </span>
          ))}
        </h1>
        <div className="actions">
          {h.primary && (
            <CyberButton href={h.primaryHref} down>
              {h.primary}
            </CyberButton>
          )}
          {h.secondary && (
            <CyberButton href={h.secondaryHref} variant="secondary">
              {h.secondary}
            </CyberButton>
          )}
        </div>
      </div>
    </section>
  );
}
function Projects({ site }: { site: Site }) {
  const samplesOnly =
    site.projects.length > 0 && site.projects.every((p) => p.sample);
  return (
    <section className="projects" id="projects">
      <CyberSectionTitle text="PROJECTS" count={site.projects.length}>
        {samplesOnly && <span className="sample">샘플</span>}
      </CyberSectionTitle>
      {site.projects.map((p, i) => (
        <article key={p.id} className="project">
          <div className="info">
            <div className="projectIndex">
              <div className="seq">
                <CyberCounter value={i + 1} />
                {p.is_featured && <span aria-label="대표 프로젝트"> ★</span>}
              </div>
              {p.sample && !samplesOnly && <span className="sample">샘플</span>}
            </div>
            <h3
              className={
                p.title.length >= 8 ? "long" : p.title.length >= 6 ? "mid" : ""
              }
            >
              {p.title}
            </h3>
            {p.short_description && <p>{p.short_description}</p>}
            {p.technologies.length > 0 && (
              <small>{p.technologies.join(" · ")}</small>
            )}
            {p.show_detail_button && (
              <CyberButton href={"/projects/" + p.slug} variant="outline">
                상세보기
              </CyberButton>
            )}
          </div>
          <Gallery
            layout={p.layout_type}
            items={site.media.filter(
              (m) => m.project_id === p.id && m.is_visible,
            )}
          />
        </article>
      ))}
      {!site.projects.length && (
        <p className="empty">공개된 프로젝트가 없습니다.</p>
      )}
    </section>
  );
}
function Paragraphs({ text }: { text: string }) {
  return text.split("\n").map((line, i) => {
    const picture = line.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (picture && https(picture[2]))
      return (
        <div className="inlinePic" key={i}>
          <Photo src={picture[2]} alt={picture[1]} fit="contain" sizes="85vw" />
        </div>
      );
    if (/^#{1,3} /.test(line))
      return <h3 key={i}>{line.replace(/^#+ /, "")}</h3>;
    if (line.startsWith("- "))
      return (
        <ul key={i}>
          <li>{line.slice(2)}</li>
        </ul>
      );
    return line && <p key={i}>{line}</p>;
  });
}
function Detail({ site, p }: { site: Site; p: Project }) {
  const all = site.projects,
    i = all.indexOf(p);
  const next = all[(i + 1) % all.length],
    prev = all[(i + all.length - 1) % all.length];
  const items = site.media.filter((m) => m.project_id === p.id && m.is_visible);
  const cover =
    p.cover_path || items.find((m) => m.media_type === "image")?.file_path;
  return (
    <main className="inner">
      <div className="projectNav">
        <Link href="/#projects" className="back">
          <ArrowLeft /> PROJECTS / {num(i + 1)}
        </Link>
        {p.sample && <span className="sample">샘플</span>}
      </div>
      <div className="feature">
        <div>
          <h1>{p.title}</h1>
          {p.short_description && <p>{p.short_description}</p>}
          {p.description && <Paragraphs text={p.description} />}
          {(
            [
              ["제작 목적", p.purpose],
              ["개발 기간", p.development_period],
              ["담당 역할", p.role],
              ["주요 기능", p.features],
              ["기술 스택", p.technologies],
            ] as const
          ).map(
            ([label, value]) =>
              value.length > 0 && (
                <section key={label}>
                  <h3>{label}</h3>
                  {typeof value === "string" ? (
                    <p>{value}</p>
                  ) : (
                    <Tags items={value} />
                  )}
                </section>
              ),
          )}
          {p.process && (
            <section>
              <h3>개발 과정</h3>
              <Paragraphs text={p.process} />
            </section>
          )}
          <div className="actions">
            {p.external_url && (
              <CyberButton href={p.external_url}>사이트 방문</CyberButton>
            )}
            {p.github_url && (
              <CyberButton href={p.github_url} variant="secondary">
                GitHub
              </CyberButton>
            )}
          </div>
        </div>
        {cover && (
          <div className="cover">
            <Photo eager src={cover} alt={p.title} fit="contain" sizes="55vw" />
          </div>
        )}
      </div>
      <Gallery full items={items} />
      {all.length > 1 && (
        <div className="neighbors">
          <Link href={"/projects/" + prev.slug}>
            <ArrowLeft />
            {prev.title}
          </Link>
          <Link href={"/projects/" + next.slug}>
            {next.title}
            <ArrowRight />
          </Link>
        </div>
      )}
    </main>
  );
}
function Tags({ items }: { items: string[] }) {
  return (
    <div className="tags">
      {items.map((s, i) => (
        <span key={i}>{s}</span>
      ))}
    </div>
  );
}
function About({ site }: { site: Site }) {
  const a = site.about;
  const media: Media[] = site.gallery
    .filter((g) => g.is_visible)
    .map((g) => ({
      ...g,
      file_path: g.image_path,
      alt_text: g.title,
      aspect_ratio: "16/9",
      external_url: "",
      thumbnail_path: "",
      media_type: "image",
      project_id: "",
      object_fit: "cover",
      youtube_id: "",
    }));
  return (
    <main className="inner">
      <CyberSectionTitle text="ABOUT" />
      <div className="feature">
        <div>
          <span className="kicker">{a.job_title}</span>
          <h1>{a.display_name}</h1>
          <p>{a.introduction}</p>
          {(
            [
              ["전문 분야", a.specialties],
              ["개발 경력", a.experiences],
              ["기술 스택", a.skills],
              ["도구", a.tools],
            ] as const
          ).map(
            ([label, items]) =>
              !!items.length && (
                <section key={label}>
                  <h3>{label}</h3>
                  <Tags items={items} />
                </section>
              ),
          )}
          <CyberButton href="/contact" variant="secondary">
            CONTACT
          </CyberButton>
        </div>
        {a.profile_image_path ? (
          <div className="cover">
            <Photo
              src={a.profile_image_path}
              alt={a.display_name}
              fit="contain"
            />
          </div>
        ) : (
          <div className="aboutArt">
            <CodeXml />
          </div>
        )}
      </div>
      <Gallery full items={media} />
    </main>
  );
}
function Contact({ site }: { site: Site }) {
  const [copied, set] = useState("");
  const rows = site.contacts.filter((c) => c.is_visible);
  return (
    <main className="inner">
      <CyberSectionTitle text="CONTACT" />
      <div className="contacts">
        {rows.map((c) => {
          const Icon =
            (
              {
                email: Mail,
                phone: Phone,
                kakao: MessageCircle,
                instagram: AtSign,
                github: GitBranch,
                youtube: Video,
              } as Record<string, typeof Mail>
            )[c.type] || Globe;
          return (
            <div key={c.id}>
              <Icon />
              <a
                href={c.href}
                target={https(c.href) ? "_blank" : undefined}
                rel="noopener noreferrer"
              >
                <small>{c.label}</small>
                {c.value}
                <ArrowUpRight />
              </a>
              {c.type === "email" && (
                <CyberIconButton
                  aria-label="이메일 복사"
                  onClick={async () => {
                    await navigator.clipboard.writeText(c.value);
                    set(c.id);
                    setTimeout(() => set(""), 2000);
                  }}
                >
                  {copied === c.id ? <Check /> : <Copy />}
                </CyberIconButton>
              )}
            </div>
          );
        })}
        {!rows.length && <p className="empty">공개된 연락처가 없습니다.</p>}
      </div>
      <CyberButton href="/#projects" variant="secondary">
        PROJECTS
      </CyberButton>
    </main>
  );
}
const updates = "ksh-portfolio-updates";
export function notifyPortfolioSaved(revision: number) {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(updates);
  channel.postMessage(revision);
  channel.close();
}

export function Portfolio({
  site,
  path,
  preview = false,
}: {
  site: Site;
  path: string;
  preview?: boolean;
}) {
  const s = site.settings,
    t = s.theme_settings,
    p = site.projects.find((p) => "projects/" + p.slug === path);
  const router = useRouter();
  useEffect(() => {
    if (preview || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(updates);
    channel.onmessage = ({ data }) => {
      if (typeof data === "number" && data > s.revision) router.refresh();
    };
    return () => channel.close();
  }, [preview, router, s.revision]);
  const sampleAbout =
    process.env.NODE_ENV === "development" &&
    path === "about" &&
    site.projects.length > 0 &&
    site.projects.every((project) => project.sample);
  const style = {
    "--bg": t.bg,
    "--color-primary": t.primary,
    "--color-pink": t.pink,
    "--color-cyan": t.cyan,
    "--color-background": t.bg,
    "--color-white": t.text,
    "--pink": t.pink,
    "--cyan": t.cyan,
    "--text": t.text,
    "--glow": t.glow,
    "--space": t.space + "px",
    "--gap": t.gap + "px",
  } as CSSProperties;
  return (
    <div
      style={style}
      className={[
        "site",
        t.animation ? "" : "still",
        t.grid ? "gridBg" : "",
        t.scan ? "scan" : "",
        t.button,
      ].join(" ")}
    >
      <Header site={site} path={path} />
      {preview || sampleAbout ? (
        <span className="sample">
          {preview ? "관리자 미리보기" : "SAMPLE · 샘플 미리보기"}
        </span>
      ) : null}
      {p ? (
        <Detail site={site} p={p} />
      ) : path === "about" ? (
        <About site={site} />
      ) : path === "contact" ? (
        <Contact site={site} />
      ) : (
        <main>
          {!path && s.hero_settings.visible && <Hero hero={s.hero_settings} />}
          <Projects site={site} />
        </main>
      )}
      <footer>
        <span>{s.copyright}</span>
        <span>{s.footer_text}</span>
        <i />
      </footer>
    </div>
  );
}
