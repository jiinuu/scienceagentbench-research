import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { TraceEvent } from "./trace-dashboard-data";

export type BodyPart = NonNullable<TraceEvent["body"]>["parts"][keyof NonNullable<TraceEvent["body"]>["parts"]];

function pageOffsets(text: string) {
  const offsets = [0];
  let start = 0;
  while (text.length - start > 60_000) {
    let end = start + 60_000;
    const lineEnd = text.lastIndexOf("\n", end - 1);
    const lastChar = text.charCodeAt(end - 1);
    if (lineEnd >= start + 30_000) end = lineEnd + 1;
    else if (lastChar >= 0xd800 && lastChar <= 0xdbff) end--;
    offsets.push(end);
    start = end;
  }
  return [...offsets, text.length];
}

export function IOPanel({ part, title }: { part: BodyPart; title: string }) {
  const text = part?.text ?? "";
  const offsets = useMemo(() => pageOffsets(text), [text]);
  const count = offsets.length - 1;
  const [page, setPage] = useState(0);
  const [copyStatus, setCopyStatus] = useState("");
  const currentPage = Math.min(page, count - 1);
  return <section className="io-content" aria-label={title}>
    <div className="io-panel-heading"><h3>{title}</h3>
      {part && <span>{part.chars.toLocaleString("ko-KR")}자{part.omittedAt && (part.omittedAt === "start" ? " · 끝부분만 표시" : " · 앞부분만 표시")}</span>}
    </div>
    {count > 1 && <div className="io-pages">
      <button type="button" disabled={currentPage === 0} aria-label="이전 페이지" onClick={() => setPage(currentPage - 1)}><ArrowLeft size={14}/></button>
      <label><select aria-label={title + " 페이지"} value={currentPage} onChange={event => setPage(Number(event.target.value))}>
        {offsets.slice(0, -1).map((start, index) => <option key={start} value={index}>{index + 1}</option>)}
      </select> / {count}</label>
      <button type="button" disabled={currentPage === count - 1} aria-label="다음 페이지" onClick={() => setPage(currentPage + 1)}><ArrowRight size={14}/></button>
      <button type="button" className="io-copy" aria-live="polite" onClick={async () => {
        try { await navigator.clipboard.writeText(text); setCopyStatus("복사됨"); }
        catch { setCopyStatus("복사 권한 확인"); }
      }}>{copyStatus || "본문 전체 복사"}</button>
    </div>}
    {text ? <pre key={currentPage} tabIndex={0}>{text.slice(offsets[currentPage], offsets[currentPage + 1])}</pre> :
      <p className="io-empty">{part ? "기록된 출력 없음" : "본문 기록 없음"}</p>}
  </section>;
}
