"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCcw } from "lucide-react";
import { apiCall } from "@/lib/api/client";
import { buildPerformanceSeries, formatTokenCount, type DailyUsage } from "@/lib/usageStats";
import type { ChartPeriod } from "@/lib/tier";
import styles from "./page.module.css";

type Breakdown = { agent: string; name: string; status: string; count: number; tokens: number };
type Execution = { id: string; projectId: string; projectName: string; name: string; status: string; model: string | null; provider: string | null; tokens: number | null; startedAt: string | null; completedAt: string | null; createdAt: string };
type Activity = { since: string; asOf: string; daily: DailyUsage[]; breakdown: Breakdown[]; recent: Execution[]; totals: { count: number; tokens: number; tasks: number; averageDurationMs: number | null } };
const labels: Record<ChartPeriod,string> = { week: "7 days", month: "30 days", year: "12 months" };
const terminal = new Set(["completed","failed","interrupted"]);
function duration(ms: number | null) {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return "—";
  const s = Math.round(ms / 1000);
  return s >= 60 ? Math.floor(s / 60) + "m " + (s % 60) + "s" : s + "s";
}
function modelName(model: string | null) { return model ? model.split(":").pop()!.replace(/^evomap-/i, "").replace(/-/g, " ") : "Unknown model"; }
export default function AgentActivity({ activeAgents }: { activeAgents: number }) {
  const [period,setPeriod] = useState<ChartPeriod>("week");
  const [data,setData] = useState<Activity | null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [revision,setRevision] = useState(0);
  const [metric,setMetric] = useState<"tasks"|"tokens">("tasks");
  const refresh = useCallback(() => setRevision(n => n + 1),[]);
  useEffect(() => {
    let alive = true, pending = false;
    const controller = new AbortController();
    setData(null); setLoading(true); setError("");
    const load = async (): Promise<void> => {
      if (!alive || pending || document.visibilityState === "hidden") return;
      pending = true;
      try {
        const result = await apiCall<{success:boolean;data:Activity}>("/generation/activity?period="+period,{cache:"no-store",signal:controller.signal});
        if (alive) { setData(result.data); setError(""); }
      } catch {
        if (alive) setError("Agent activity could not be loaded. Check the backend and refresh.");
      } finally { pending=false; if(alive)setLoading(false); }
    };
    void load();
    const timer = window.setInterval((): void => { void load(); },15000);
    const onVisible = (): void => { if(document.visibilityState==="visible") void load(); };
    document.addEventListener("visibilitychange",onVisible);
    return (): void => {alive=false;controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",onVisible);};
  },[period,revision]);
  const points = useMemo(() => buildPerformanceSeries(data?.daily ?? [],period,data ? new Date(data.asOf) : new Date()),[data,period]);
  const max = Math.max(1,...points.map(p=>p[metric]));
  const rows = useMemo(() => {
    const grouped = new Map<string,{name:string;completed:number;failed:number;interrupted:number;active:number;tokens:number;count:number}>();
    for(const item of data?.breakdown ?? []){
      const r=grouped.get(item.agent) ?? {name:item.name,completed:0,failed:0,interrupted:0,active:0,tokens:0,count:0};
      if(item.status==="completed")r.completed+=item.count;else if(item.status==="failed")r.failed+=item.count;else if(item.status==="interrupted")r.interrupted+=item.count;else r.active+=item.count;
      r.tokens+=item.tokens;r.count+=item.count;grouped.set(item.agent,r);
    }
    return [...grouped.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  },[data]);
  const failed=rows.reduce((n,r)=>n+r.failed,0), interrupted=rows.reduce((n,r)=>n+r.interrupted,0), running=rows.reduce((n,r)=>n+r.active,0);
  return <section className={styles.activityPanel} aria-label="Agent usage and activity">
    <header className={styles.activityHeader}><div><h2>Usage &amp; activity</h2><p>Execution history from your account, across devices.</p></div><div className={styles.activityControls}><select aria-label="Activity period" value={period} onChange={e=>setPeriod(e.target.value as ChartPeriod)}>{Object.entries(labels).map(([id,label])=><option value={id} key={id}>{label}</option>)}</select><button type="button" onClick={refresh} disabled={loading}><RefreshCcw size={15}/> Refresh</button></div></header>
    {error && <p role="alert" className={styles.activityError}>{error}{data ? " Showing the last successful update." : ""}</p>}
    {loading && !data && <p role="status" className={styles.activitySurface}>Loading recorded agent activity…</p>}
    {data && <>
      <div className={styles.activityMetrics}>{[
        ["Recorded tokens",formatTokenCount(data.totals.tokens)],["Completed attempts",String(data.totals.tasks)],["Failed attempts",String(failed)],["Average successful run",duration(data.totals.averageDurationMs)],["In progress",String(running)],["Interrupted",String(interrupted)]
      ].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <section className={styles.activitySurface}><div className={styles.activityHeader}><div><h3>Execution trend</h3><p>UTC dates · {labels[period]}</p></div><div className={styles.activityControls}><button aria-pressed={metric==="tasks"} onClick={()=>setMetric("tasks")}>Completed</button><button aria-pressed={metric==="tokens"} onClick={()=>setMetric("tokens")}>Tokens</button></div></div>
      {data.totals.count===0 ? <p className={styles.activityEmpty}>No recorded agent executions in this period.</p> : <div className={styles.activityChart} role="img" aria-label={metric==="tasks"?"Completed agent attempts over time":"Recorded token usage over time"}>{points.map((p,i)=><div key={i} className={styles.activityColumn} title={p.label+": "+p[metric].toLocaleString()}><div className={styles.activityBarTrack}><div className={styles.activityBar} style={{height:(p[metric]/max*100)+"%"}}/></div><small>{period==="month"&&i%5!==0&&i!==points.length-1?"":p.label}</small></div>)}</div>}
      </section>
      <section className={styles.activitySurface}><div className={styles.activityHeader}><div><h3>Activity by agent</h3><p>{activeAgents} agents enabled in your current configuration · retries counted as separate attempts.</p></div></div><div className={styles.activityTableWrap}><table className={styles.activityTable}><thead><tr><th>Agent</th><th>Completed</th><th>Failed</th><th>Interrupted</th><th>In progress</th><th>Tokens</th></tr></thead><tbody>{rows.map(r=><tr key={r.name}><td>{r.name}</td><td>{r.completed}</td><td>{r.failed}</td><td>{r.interrupted}</td><td>{r.active}</td><td>{r.tokens.toLocaleString()}</td></tr>)}</tbody></table>{!rows.length&&<p className={styles.activityEmpty}>No activity recorded yet.</p>}</div></section>
      <section className={styles.activitySurface}><div className={styles.activityHeader}><div><h3>Recent executions</h3><p>Latest 50 attempts in the selected period.</p></div></div><div className={styles.activityList}>{data.recent.map(r=><div className={styles.activityEntry} key={r.id}><div><strong>{r.name}</strong><Link href={"/dashboard/projects/"+r.projectId}>{r.projectName}</Link><small>{modelName(r.model)} · {r.provider||"Unknown provider"}</small></div><div><span className={styles.executionStatus} data-status={r.status}>{r.status}</span><small>{r.tokens && r.tokens>0?r.tokens.toLocaleString()+" tokens":"Usage not recorded"}</small><small>{r.startedAt&&r.completedAt?duration(Date.parse(r.completedAt)-Date.parse(r.startedAt)):terminal.has(r.status)?"Duration not recorded":"In progress"}</small><small>{new Date(r.createdAt).toLocaleString()}</small></div></div>)}{!data.recent.length&&<p className={styles.activityEmpty}>No recent executions.</p>}</div></section>
      <p className={styles.activityNote}>Recorded usage may include historical estimates and excludes unreported provider charges or failed requests without usage records. This is not your provider credit balance. Last updated {new Date(data.asOf).toLocaleTimeString()}.</p>
    </>}
  </section>;
}
