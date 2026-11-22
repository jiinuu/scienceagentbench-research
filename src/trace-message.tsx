import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Code2, FileText } from "lucide-react";
import { IOPanel, type BodyPart } from "./trace-io-panel";
import { decodeMessage, fieldLabels, isCode, isCompact, valueLabel, type MessageValue } from "./trace-message-data";

function Disclosure({ label, children, initial = false }: { label: string; children: ReactNode; initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return <details className="message-disclosure" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{label}<ChevronDown size={14}/></summary>{open && children}
  </details>;
}

function Value({ value, field = "", title }: { value: MessageValue; field?: string; title?: string }) {
  if (typeof value === "string" && !isCode(field)) {
    const nested = decodeMessage(value);
    if (nested.structured) return <Value value={nested.value} field={field} title={title}/>;
  }
  if (typeof value === "string" && isCode(field)) {
    return <IOPanel part={{ text: value, chars: value.length, omittedAt: null }} title={title ?? fieldLabels[field] ?? field}/>;
  }
  if (Array.isArray(value)) {
    if (!value.length) return <p className="message-empty">없음</p>;
    if (value.every(item => item === null || typeof item !== "object")) {
      return <ul className="message-list">{value.map((item, index) => <li key={index}>{valueLabel("", item)}</li>)}</ul>;
    }
    return <div className="message-sequence">{value.map((item, index) => <Disclosure key={index}
      label={(field === "accepted_cells" ? "성공한 셀 " : field === "goal_history" ? "이전 목표 " : "항목 ") + (index + 1)}>
      <Value value={item}/>
    </Disclosure>)}</div>;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value);
    const compact = entries.filter(([key, item]) => isCompact(key, item));
    const blocks = entries.filter(([key, item]) => !isCompact(key, item));
    return <>
      {compact.length > 0 && <dl className="message-facts">{compact.map(([key, item]) => <div key={key}>
        <dt title={key}>{fieldLabels[key] ?? key}</dt><dd>{valueLabel(key, item)}</dd>
      </div>)}</dl>}
      {blocks.map(([key, item]) => <Field key={key} name={key} value={item}/>)}
      {entries.length === 0 && <p className="message-empty">없음</p>}
    </>;
  }
  const text = typeof value === "string" ? value : valueLabel(field, value);
  return text.length > 60_000 ? <IOPanel part={{ text, chars: text.length, omittedAt: null }} title={title ?? "본문"}/> :
    <p className="message-prose">{text || "없음"}</p>;
}

function Field({ name, value }: { name: string; value: MessageValue }) {
  const label = fieldLabels[name] ?? name;
  if (Array.isArray(value) && ["accepted_cells", "goal_history"].includes(name)) {
    return <Disclosure label={label + " · " + value.length + "개"}><Value value={value} field={name}/></Disclosure>;
  }
  if (name === "input" || name === "visible_task_card" || name === "execution_contract" || name === "failed_cell") {
    return <Disclosure label={label}><Value value={value} field={name} title={label}/></Disclosure>;
  }
  const empty = value === "" || value === null || Array.isArray(value) && value.length === 0;
  if (empty) return <dl className="message-facts"><div><dt>{label}</dt><dd>없음</dd></div></dl>;
  if (isCode(name)) return <div className={"message-code" + (name === "recent_diagnostic" || name === "stderr" ? " message-diagnostic" : "")}>
    <Value value={value} field={name} title={label}/>
  </div>;
  return <section className="message-field" aria-label={label}><h4>{label}</h4><Value value={value} field={name}/></section>;
}

export function TraceMessage({ part, title, kind = "input" }: { part: BodyPart; title: string; kind?: "input" | "output" | "text" }) {
  const parsed = useMemo(() => decodeMessage(part?.text ?? ""), [part?.text]);
  if (!part) return <p className="message-empty">본문 기록 없음</p>;
  const code = !parsed.structured && kind === "output" && /^(?:```(?:python)?\s*\n|from \w|import \w|#!.*python|def \w)/.test(part.text.trim());
  return <section className="trace-message" aria-label={title}>
    <header className="message-heading"><h3>{kind === "output" ? <Code2 size={15}/> : <FileText size={15}/>} {title}</h3>
      <span>{part.chars.toLocaleString("ko-KR")}자</span></header>
    {part.omittedAt && <p className="request-note">저장 파일에 남은 {part.omittedAt === "start" ? "끝부분" : "앞부분"}을 표시합니다.</p>}
    {code ? <IOPanel part={part} title="생성 코드"/> : <div className="message-reading"><Value value={parsed.value}/></div>}
    {parsed.structured && <Disclosure label="JSON 원문 보기"><IOPanel part={part} title="저장된 원문 전체"/></Disclosure>}
  </section>;
}
