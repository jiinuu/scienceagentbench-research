import { useEffect, useState } from "react";
import { Activity, ArrowRight, Check, ChevronRight, CircleAlert, LockKeyhole } from "lucide-react";
import "./casting-example.css";

// Public excerpt, 2026-12-12. Only counts and relative times in ms.
// Each call has the same three opening and three closing events. The middle
// receipts are consecutive tool argument fragments. No private API requests.
const measures = [
  { modelMs: 2426, toolMs: 172, input: 2126, output: 19,
    arrivals: [1557.7, 1559.4, 1793.7, 1795.5, 1802.7, 1803.6, 1804.3, 1804.9, 1815.8, 1855.5, 1856.3, 2423.2] },
  { modelMs: 2692, toolMs: 156, input: 2228, output: 22,
    arrivals: [1783.9, 1785.6, 2049.9, 2050.6, 2054.7, 2058.8, 2060.6, 2061.2, 2066.5, 2079.5, 2083.3, 2095.8,
      2155.2, 2160.9, 2690] },
  { modelMs: 1781, toolMs: 140, input: 3209, output: 108,
    arrivals: [509.1, 509.9, 782.6, 785.9, 806.9, 813.7, 816.7, 822.3, 823, 823.7, 830.9, 833.3,
      835.9, 838.9, 845.4, 850.2, 850.8, 851.3, 863.6, 866.8, 868.3, 868.8, 869.6, 883.6,
      886.7, 889.3, 894.4, 898.1, 900.5, 905.6, 914.5, 916.3, 916.9, 917.7, 918.3, 921.9,
      927.8, 928.8, 929.4, 936.1, 937.5, 938.2, 952.9, 954.6, 955.1, 956.4, 963.1, 965.4,
      967.2, 968, 976.1, 978.9, 984.5, 985.6, 989.3, 994.1, 997, 1002.5, 1004.6, 1005.4,
      1006.4, 1013.5, 1018.3, 1019.4, 1025, 1040.9, 1046.2, 1048.1, 1051.6, 1053.9, 1055.8, 1056.3,
      1056.9, 1064.9, 1071.4, 1072.2, 1072.7, 1076.8, 1082.3, 1084.1, 1084.7, 1088, 1090.7, 1106.6,
      1111.3, 1111.9, 1113.1, 1115.4, 1130.4, 1136, 1140.6, 1146.3, 1154.7, 1157, 1163.8, 1178.1,
      1193.9, 1232, 1238.3, 1241, 1779.5] },
  { modelMs: 1737, toolMs: 141, input: 3386, output: 108,
    arrivals: [512.3, 513.1, 769.2, 774.5, 777.2, 779.6, 781.7, 784, 784.6, 801.8, 811.5, 812.2,
      813.1, 813.6, 821.2, 823, 823.6, 828.6, 829.3, 844.2, 848.6, 850.5, 854.3, 855.1,
      857.4, 859.4, 864.6, 868.1, 872.1, 876.6, 880.1, 881.6, 882.1, 882.6, 883.6, 894.1,
      898.2, 902.4, 904.4, 908, 909.3, 910.4, 911.8, 920.1, 922.6, 926.3, 932.4, 933.6,
      934.5, 936.3, 937, 943.8, 948.2, 951.2, 951.8, 954.9, 960.3, 962.9, 966.9, 969.8,
      970.6, 973.2, 975.4, 977.5, 978.1, 981.9, 983.9, 995.8, 1000.2, 1000.9, 1001.5, 1010.2,
      1014.2, 1016.1, 1016.6, 1020.2, 1027.9, 1030.1, 1033, 1038.1, 1040, 1042.7, 1045.3, 1047.9,
      1049, 1050.7, 1051.3, 1052.9, 1059.6, 1062.1, 1064.8, 1070.6, 1073.2, 1077, 1084.6, 1087,
      1088.4, 1095.1, 1151.9, 1153, 1735.8] },
  { modelMs: 1424, toolMs: 359, input: 3560, output: 25,
    arrivals: [474.4, 475.7, 754.1, 761.4, 767.7, 772.5, 777.2, 779.5, 782.5, 789.2, 792.3, 799.8,
      804.4, 822.1, 845.7, 873.9, 875.7, 1421.8] },
];

// These are dashboard selectors only. The team dashboard authenticates every read.
const teamRun = "v3-2bd828b4-778e-411e-92f4-2cb3c8426f47";
const logEvents = ["event-00004","event-00007","event-00010","event-00013","d1d9c00103974a8a86db6d98cb154c37"];
const steps = [
  { title: "파일 목록 확인", result: "목록 반환",
    detail: "러너가 입력 폴더의 파일 목록을 확인했습니다. 목록에는 데이터 설명서가 있었습니다.",
    next: "Luna가 목록에서 데이터 설명서를 골랐습니다." },
  { title: "파일 읽기", result: "설명서 전달",
    detail: "Luna는 목록에서 데이터 설명서를 선택했습니다. 러너가 파일을 읽고 각 열의 의미가 담긴 내용을 전달했습니다.",
    next: "Luna가 데이터의 형태를 확인할 명령을 요청했습니다." },
  { title: "명령 실행", result: "실행 거절", error: true,
    detail: "Luna가 명령으로 Python 코드를 바로 실행하려 했습니다. 러너는 먼저 파일로 저장해야 한다는 오류를 돌려줬습니다.",
    next: "오류를 전달받은 Luna가 코드 저장을 요청했습니다." },
  { title: "코드 저장", result: "파일 생성",
    detail: "러너가 데이터의 행과 열 개수를 확인하는 Python 코드를 파일로 저장했습니다.",
    next: "Luna가 방금 저장한 파일을 실행하도록 요청했습니다." },
  { title: "Python 실행", result: "정상 종료",
    detail: "러너가 데이터의 행과 열 개수를 확인하는 코드를 실행했습니다. 출력은 5,673자였고 오류는 없었습니다.",
    next: "러너가 실행 결과를 전달하자 Luna는 실험 메모 저장을 요청했습니다." }
];

const number = (n: number) => n.toLocaleString("ko-KR", { maximumFractionDigits: 1 });
const readCall = () => {
  const id = Number(new URLSearchParams(location.search).get("call"));
  return Number.isInteger(id) && id > 0 && id <= steps.length ? id : 5;
};

function Receipts({ times, total }: { times: number[]; total: number }) {
  const n = times.length;
  const labels = ["응답 시작", "생성 중", "도구 요청 시작", "도구 입력 조각", "도구 입력 완료", "도구 요청 완료", "응답 완료"];
  return <section className="ct-receipts" aria-label="스트리밍 도착 순서">
    <h3>스트리밍 도착 순서 <span>{n}개 이벤트</span></h3>
    <p>모델 호출 시작부터 각 이벤트를 받기까지 걸린 시간입니다. 연속으로 도착한 조각은 한 줄로 묶었습니다.</p>
    <table><thead><tr><th>순서</th><th>이벤트</th><th aria-label="전체 호출 시간에서의 위치" /><th>경과 시간</th></tr></thead>
    <tbody>{labels.map((label, i) => {
      const from = i <= 3 ? i : n - 7 + i;
      const to = i === 3 ? n - 4 : from;
      const range = from !== to;
      return <tr key={label}>
        <td>{from + 1}{range && "–" + (to + 1)}</td>
        <td>{label}{range && " " + (to - from + 1) + "개"}</td>
        <td aria-hidden="true"><div className="ct-rail">{times.slice(from, to + 1).map((ms, pos) =>
          <i key={pos} style={{left: Math.min(100, ms / total * 100) + "%"}} />)}</div></td>
        <td>{number(times[from])}{range && "–" + number(times[to])} ms</td>
      </tr>;
    })}</tbody></table>
  </section>;
}

export function CastingExample() {
  const [call, setCall] = useState(readCall);
  const step = steps[call - 1];
  const m = measures[call - 1];
  useEffect(() => {
    document.title = "주조 품질보증 · 실행 트레이스 예시";
    const onChange = () => setCall(readCall());
    window.addEventListener("popstate", onChange);
    return () => window.removeEventListener("popstate", onChange);
  }, []);
  function select(id: number) {
    if (id === call) return;
    const url = new URL(location.href);
    url.searchParams.set("call", String(id));
    history.pushState(null, "", url);
    setCall(id);
  }
  return <div className="ct-page">
    <header><div><Activity size={20} aria-hidden="true" /> 실행 트레이스 <span>/</span> 주조 품질보증 <time dateTime="2026-12-12">2026. 12. 12.</time></div></header>
    <main>
      <h1>Luna가 선택한 도구와 실행 결과</h1>
      <p className="ct-intro">세 번째 호출에서 명령 실행이 거절됐습니다. Luna는 코드를 파일로 저장한 뒤 Python으로 실행했습니다.</p>
      <div className="ct-grid">
        <nav aria-label="모델 호출 선택">
          <h2>실험 초반의 다섯 호출</h2>
          {steps.map((row, i) => <button type="button" key={row.title} aria-pressed={call === i + 1} onClick={() => select(i + 1)}>
            <b>{i + 1}</b><div>{row.title}<small className={row.error ? "ct-fail" : ""}>
              {row.error ? <CircleAlert size={15} /> : <Check size={15} />}{row.result}</small></div>
            <ChevronRight size={18} aria-hidden="true" />
          </button>)}
        </nav>
        <article>
          <div aria-live="polite" aria-atomic="true">
            <div className="ct-call-heading">
              <h2>호출 {call} · {step.title}</h2>
              <a href={`/team-trace.html?run=${teamRun}&view=logs&event=${logEvents[call - 1]}&io=1`}
                aria-label={`호출 ${call} 원본 로그 보기 · 팀 비밀번호 필요`}>
                <LockKeyhole size={15} aria-hidden="true" /> 원본 로그 보기
              </a>
            </div>
            <p>{step.detail}</p>
            <p className="ct-next"><ArrowRight size={17} aria-hidden="true" /><strong>다음 요청</strong>{step.next}</p>
          </div>
          <dl>
            {[["모델 호출", number(m.modelMs) + " ms"],["도구 실행", number(m.toolMs) + " ms"],
              ["입력 토큰", number(m.input)],["출력 토큰",number(m.output)]].map(([name, value]) =>
              <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
          </dl>
          <Receipts times={m.arrivals} total={m.modelMs}/>
        </article>
      </div>
      <footer><LockKeyhole size={15} aria-hidden="true" />실제 실험의 일부를 요약했습니다. 코드와 원본 로그는 팀 비밀번호를 입력한 뒤 볼 수 있습니다.</footer>
    </main>
  </div>;
}
