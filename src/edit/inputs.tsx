import type { ComponentChildren } from "preact";
import { Icon } from "./Icon";
import "./fields.css";

const FIELD =
  "block w-full rounded-md border border-(--color-line) bg-(--color-card) px-3 py-2 text-sm text-(--color-ink) transition-colors placeholder:text-(--color-ink-2) hover:border-(--color-ink-2)";
const FIELD_LABEL = "mb-1.5 block text-sm font-medium";

const icons = { profile: "user", links: "link", works: "grid", more: "settings" } as const;

export function Group(props: {
  name: keyof typeof icons | "stats";
  title: string;
  list?: { count: number; addLabel: string; onAdd: () => void };
  children: ComponentChildren;
}) {
  const { name, title, list, children } = props;
  const Heading = name === "stats" ? "h3" : "h2";
  const heading = (
    <Heading class="edit-heading">
      {name !== "stats" && <Icon name={icons[name]} size={20} />}
      {title}
      {list && <span class="mono text-sm text-(--color-accent)">{list.count}</span>}
      {name === "more" && <Icon name="down" />}
    </Heading>
  );
  if (name === "more") {
    return (
      <details data-edit-group={name}>
        <summary>{heading}</summary>
        {children}
      </details>
    );
  }
  return (
    <section data-edit-group={name}>
      <div class="edit-heading-row">
        {heading}
        {list && (
          <button class="btn" onClick={list.onAdd}>
            <Icon name="plus" />{list.addLabel}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

export function RowControls(props: {
  index: number;
  count: number;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
  upLabel: string;
  downLabel: string;
  removeLabel: string;
}) {
  return (
    <div class="edit-row-controls">
      <button class="icon-btn" disabled={props.index === 0} title={props.upLabel} aria-label={props.upLabel} onClick={props.onUp}>
        <Icon name="up" />
      </button>
      <button class="icon-btn" disabled={props.index === props.count - 1} title={props.downLabel} aria-label={props.downLabel} onClick={props.onDown}>
        <Icon name="down" />
      </button>
      <button class="icon-btn" title={props.removeLabel} aria-label={props.removeLabel} onClick={props.onRemove}>
        <Icon name="trash" />
      </button>
    </div>
  );
}

export function Text(props: {
  label: string;
  value: string | number | undefined;
  onInput: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label class="block">
      <span class={FIELD_LABEL}>{props.label}</span>
      <input
        class={FIELD}
        value={props.value == null ? "" : String(props.value)}
        placeholder={props.placeholder ?? ""}
        onInput={(e) => props.onInput((e.target as HTMLInputElement).value)}
      />
    </label>
  );
}

// 多行文本：介绍 / 一句话 / 页脚这类偏长的字段用它，比单行输入好写好读。
export function Area(props: {
  label: string;
  value: string | undefined;
  onInput: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label class="block">
      <span class={FIELD_LABEL}>{props.label}</span>
      <textarea
        class={`${FIELD} min-h-18 leading-relaxed`}
        value={props.value ?? ""}
        placeholder={props.placeholder ?? ""}
        onInput={(e) => props.onInput((e.target as HTMLTextAreaElement).value)}
      />
    </label>
  );
}

export function Check(props: {
  label: string;
  checked: boolean | undefined;
  onToggle: (v: boolean) => void;
}) {
  return (
    <label class="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        // 勾选态用墨色，别落成浏览器默认蓝、也不铺朱砂（朱砂只留给数据/印章/focus/残留）
        style="accent-color: var(--color-ink)"
        class="size-4"
        checked={!!props.checked}
        onChange={(e) => props.onToggle((e.target as HTMLInputElement).checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

export function Select(props: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onInput: (v: string) => void;
}) {
  return (
    <label class="block">
      <span class={FIELD_LABEL}>{props.label}</span>
      <select
        class={FIELD}
        value={props.value}
        onChange={(e) => props.onInput((e.target as HTMLSelectElement).value)}
      >
        {props.options.map((o) => (
          <option value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
