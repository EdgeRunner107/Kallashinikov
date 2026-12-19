"use client";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Play } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { https, num } from "@/lib/model";

type Action = {
  children: ReactNode;
  variant?: "primary" | "secondary" | "outline";
  down?: boolean;
} & (
  | { href: string }
  | ({ href?: never } & ButtonHTMLAttributes<HTMLButtonElement>)
);
export function CyberButton(props: Action) {
  const { children, variant = "primary", down = false } = props;
  const cls = "action " + variant;
  const body = (
    <>
      <span>
        {children} {down ? <ArrowDown /> : <ArrowUpRight />}
      </span>
      <i aria-hidden />
    </>
  );
  if (props.href !== undefined)
    return (
      <Link
        className={cls}
        href={props.href}
        {...(https(props.href)
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
      >
        {body}
      </Link>
    );
  return (
    <button
      className={cls}
      type={props.type ?? "button"}
      disabled={props.disabled}
      onClick={props.onClick}
    >
      {body}
    </button>
  );
}
export function CyberIconButton(
  props: ButtonHTMLAttributes<HTMLButtonElement>,
) {
  return <button type="button" {...props} />;
}
export function CyberFrame({
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={"hud " + className} {...props} />;
}
export function CyberPlayButton() {
  return (
    <span className="play" aria-hidden>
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
  );
}
export function CyberDivider() {
  return (
    <>
      <div className="divider" aria-hidden />
      <i aria-hidden />
    </>
  );
}
export function CyberSectionTitle({
  text,
  count,
  children,
}: {
  text: string;
  count?: number;
  children?: ReactNode;
}) {
  return (
    <div className="heading">
      <h2>{text}</h2>
      {count !== undefined && <b>{num(count)}</b>}
      {children}
      <CyberDivider />
    </div>
  );
}
export function CyberInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} />;
}
export function CyberToggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="toggle">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}
export function CyberCounter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, set] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      el.closest(".still") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    )
      return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const started = performance.now();
      function tick(time: number) {
        const ratio = Math.min(1, Math.max(0, (time - started) / 280));
        set(Math.floor(value * ratio));
        if (ratio < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);
  return (
    <span ref={ref} aria-label={num(value)}>
      {num(shown)}
    </span>
  );
}
