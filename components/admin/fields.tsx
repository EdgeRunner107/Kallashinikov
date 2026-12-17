"use client";
import { useId, useState, type ReactNode } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensors,
  useSensor,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2 } from "lucide-react";
import { move } from "@/lib/model";

export function Field({
  label,
  value,
  onChange,
  area = false,
  hint = "",
  type = "text",
  min,
  max,
  step,
}: {
  label: string;
  value: string | number;
  onChange: (s: string) => void;
  area?: boolean;
  hint?: string;
  type?: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label className={"field " + (area ? "wide" : "")}>
      <span>
        {label}
        {type === "range" ? " · " + value : ""}
      </span>
      {area ? (
        <textarea
          rows={5}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={type}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<string, string>;
  onChange: (value: T) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {Object.entries(options).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Toggle({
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
function SortRow({
  id,
  index,
  length,
  change,
  children,
}: {
  id: string;
  index: number;
  length: number;
  change: (pos: number) => void;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <section
      ref={setNodeRef}
      className="sortable"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 2 : undefined,
      }}
    >
      <div className="moves">
        <button
          className="handle"
          {...attributes}
          {...listeners}
          aria-label="드래그하여 이동"
        >
          <GripVertical size={18} />
        </button>
        <input
          type="number"
          key={index}
          min="1"
          max={length}
          aria-label="순번"
          defaultValue={index + 1}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={(e) => {
            const n = Math.max(
              1,
              Math.min(length, Number(e.target.value) || 1),
            );
            e.target.value = String(n);
            change(n - 1);
          }}
        />
        {(
          [
            ["처음", 0],
            ["↑5", index - 5],
            ["↑1", index - 1],
            ["↓1", index + 1],
            ["↓5", index + 5],
            ["끝", length - 1],
          ] as const
        ).map(([label, to]) => (
          <button
            key={label}
            disabled={index === Math.min(length - 1, Math.max(0, to))}
            onClick={() => change(to)}
          >
            {label}
          </button>
        ))}
      </div>
      {children}
    </section>
  );
}
export function Sort<T extends { id: string }>({
  items,
  change,
  children,
}: {
  items: T[];
  change: (next: T[]) => void;
  children: (item: T, index: number) => ReactNode;
}) {
  const id = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id)
          change(
            move(
              items,
              items.findIndex((x) => x.id === active.id),
              items.findIndex((x) => x.id === over.id),
            ),
          );
      }}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {items.map((x, i) => (
          <SortRow
            key={x.id}
            id={x.id}
            index={i}
            length={items.length}
            change={(to) => {
              if (to !== i) change(move(items, i, to));
            }}
          >
            {children(x, i)}
          </SortRow>
        ))}
      </SortableContext>
    </DndContext>
  );
}
export function Strings({
  label,
  values,
  change,
}: {
  label: string;
  values: string[];
  change: (values: string[]) => void;
}) {
  const [text, set] = useState("");
  const add = () => {
    if (text.trim()) {
      change([
        ...values,
        ...text
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      ]);
      set("");
    }
  };
  return (
    <div className="strings wide">
      <span>{label}</span>
      {values.map((v, i) => (
        <div key={i} className="tools">
          <input
            aria-label={label + " " + (i + 1)}
            value={v}
            onChange={(e) =>
              change(values.map((x, j) => (j === i ? e.target.value : x)))
            }
          />
          <button disabled={!i} onClick={() => change(move(values, i, i - 1))}>
            ↑
          </button>
          <button
            disabled={i === values.length - 1}
            onClick={() => change(move(values, i, i + 1))}
          >
            ↓
          </button>
          <button
            aria-label="삭제"
            onClick={() => change(values.filter((_, j) => i !== j))}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      <div className="tools">
        <input
          value={text}
          placeholder="쉼표로 여러 항목 추가"
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
        />
        <button onClick={add}>+ 추가</button>
      </div>
    </div>
  );
}
