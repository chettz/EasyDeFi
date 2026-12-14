"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { MetricHelp } from "@/features/earn/metric-help";
import type { AaveApyWindow } from "@/lib/aave/base-usdc-reserve";
import { loadAaveApyHistory } from "./actions";

const PERIODS = [
  { id: "1W", window: "1주", axis: ["7일 전", "3일 전", "오늘"] },
  { id: "1M", window: "1달", axis: ["1달 전", "2주 전", "오늘"] },
  { id: "6M", window: "6개월", axis: ["6개월 전", "3개월 전", "오늘"] },
  { id: "1Y", window: "1년", axis: ["1년 전", "6개월 전", "오늘"] },
] as const satisfies readonly { id: string; window: AaveApyWindow; axis: readonly [string, string, string] }[];

type PeriodId = (typeof PERIODS)[number]["id"];
export type ApyPoint = { date: string; apy: string };

const FAILED = "조회 실패";
const CHART_WIDTH = 318;
const CHART_HEIGHT = 101;
const TONE_COLOR = { up: "#039855", down: "#f04452", flat: "#4e5968" } as const;
const chartDateFormat = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

function niceStep(raw: number) {
  const power = 10 ** Math.floor(Math.log10(raw));
  const error = raw / power;
  const base = error <= 1 ? 1 : error <= 2 ? 2 : error <= 2.5 ? 2.5 : error <= 5 ? 5 : 10;
  return base * power;
}

function axisScale(min: number, max: number) {
  let step = niceStep(Math.max(max - min, 0.4) / 3);
  let niceMin = Math.floor(min / step) * step;
  let niceMax = Math.ceil(max / step) * step;
  if (niceMax <= niceMin) {
    niceMin -= step;
    niceMax += step;
  }
  let intervals = Math.round((niceMax - niceMin) / step);
  while (intervals > 4) {
    step *= 2;
    niceMin = Math.floor(min / step) * step;
    niceMax = Math.ceil(max / step) * step;
    if (niceMax <= niceMin) {
      niceMin -= step;
      niceMax += step;
    }
    intervals = Math.round((niceMax - niceMin) / step);
  }
  const ticks = Array.from({ length: intervals + 1 }, (_, index) => {
    return Math.round((niceMax - index * step) * 1000) / 1000;
  });
  return { min: ticks[ticks.length - 1], max: ticks[0], ticks };
}

function formatPercent(value: number) {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return `${rounded}%`;
  const places = Number.isInteger(rounded * 10) ? 1 : 2;
  return `${rounded.toFixed(places)}%`;
}

function formatDelta(delta: number) {
  const rounded = Math.round(Math.abs(delta) * 100) / 100;
  const places = Number.isInteger(rounded) ? 0 : Number.isInteger(rounded * 10) ? 1 : 2;
  const body = rounded.toFixed(places);
  if (delta > 0) return `+${body}%p`;
  if (delta < 0) return `-${body}%p`;
  return "0%p";
}

function formatChartDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return chartDateFormat.format(date);
}

function chartPath(points: ApyPoint[]) {
  const series = points.flatMap((point) => {
    const apy = Number(point.apy);
    return Number.isFinite(apy) ? [{ date: point.date, apy }] : [];
  });
  if (series.length === 0) return null;
  const padTop = 12;
  const padBottom = 2;
  const scale = axisScale(Math.min(...series.map((point) => point.apy)), Math.max(...series.map((point) => point.apy)));
  const span = scale.max - scale.min || 1;
  const yOf = (value: number) => padTop + (1 - (value - scale.min) / span) * (CHART_HEIGHT - padTop - padBottom);
  const plotted = series.map((point, index) => {
    const x = series.length === 1 ? CHART_WIDTH / 2 : (index / (series.length - 1)) * CHART_WIDTH;
    return { ...point, x, y: yOf(point.apy) };
  });
  const line = plotted.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const last = plotted[plotted.length - 1];
  const first = plotted[0];
  const baseline = yOf(scale.min).toFixed(1);
  const area = `${line} L${last.x.toFixed(1)} ${baseline} L${first.x.toFixed(1)} ${baseline} Z`;
  const delta = Math.round((last.apy - first.apy) * 100) / 100;
  return {
    line,
    area,
    last,
    delta,
    tone: delta > 0 ? "up" : delta < 0 ? "down" : "flat",
    points: plotted,
    ticks: scale.ticks.map((value) => ({ value, label: formatPercent(value), y: yOf(value) })),
  } as const;
}

export function YieldHero({
  apy,
  initialHistory,
  product,
  loadHistory,
}: {
  apy: string;
  initialHistory: ApyPoint[] | null;
  product: "aave" | "morpho";
  loadHistory: (window: AaveApyWindow) => Promise<ApyPoint[]>;
}) {
  const [period, setPeriod] = useState<PeriodId>("1Y");
  const [history, setHistory] = useState<ApyPoint[] | null>(initialHistory);
  const [status, setStatus] = useState<"ready" | "loading" | "error">(initialHistory?.length ? "ready" : "error");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const cache = useRef(new Map<PeriodId, ApyPoint[]>(initialHistory ? [["1Y", initialHistory]] : []));
  const requestId = useRef(0);
  const selected = PERIODS.find((item) => item.id === period) ?? PERIODS[3];
  const chart = history ? chartPath(history) : null;
  const tone = chart?.tone ?? "flat";
  const toneColor = TONE_COLOR[tone];
  const hover = chart && hoverIndex !== null ? chart.points[hoverIndex] : null;

  function hoverChart(event: PointerEvent<HTMLDivElement>) {
    if (!chart) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (bounds.width === 0) return;
    const x = ((event.clientX - bounds.left) / bounds.width) * CHART_WIDTH;
    let nearest = 0;
    let distance = Infinity;
    chart.points.forEach((point, index) => {
      const gap = Math.abs(point.x - x);
      if (gap < distance) {
        distance = gap;
        nearest = index;
      }
    });
    setHoverIndex(nearest);
  }

  async function selectPeriod(next: PeriodId) {
    if (next === period) return;
    const nextIndex = PERIODS.findIndex((item) => item.id === next);
    setHoverIndex(null);
    setPeriod(next);
    const cached = cache.current.get(next);
    if (cached) {
      setHistory(cached);
      setStatus(cached.length ? "ready" : "error");
      return;
    }
    const id = ++requestId.current;
    setStatus("loading");
    try {
      const nextHistory = await loadHistory(PERIODS[nextIndex].window);
      if (id !== requestId.current) return;
      cache.current.set(next, nextHistory);
      setHistory(nextHistory);
      setStatus(nextHistory.length ? "ready" : "error");
    } catch (cause) {
      console.error(cause);
      if (id !== requestId.current) return;
      setHistory(null);
      setStatus("error");
    }
  }

  return (
    <section className={`earn-detail-hero is-${tone}`} aria-label="연 수익률">
      <div className="earn-detail-hero-top">
        <p>
          연 수익률
          <MetricHelp product={product} label="연 수익률" />
        </p>
        <div className="earn-detail-periods" role="group" aria-label="수익률 기간">
          <span
            className="earn-detail-period-highlight"
            style={{ "--period-index": String(PERIODS.findIndex((item) => item.id === period)) } as CSSProperties}
          />
          {PERIODS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === period}
              onClick={() => selectPeriod(item.id)}
            >
              {item.id}
            </button>
          ))}
        </div>
      </div>
      <div className="earn-detail-quote">
        <p className="earn-detail-apy">{apy}</p>
        {chart && status === "ready" && chart.points.length > 1 ? (
          <p className="earn-detail-delta">
            <span>{selected.axis[0]}보다</span>
            <strong>{formatDelta(chart.delta)}</strong>
          </p>
        ) : null}
      </div>
      <div className={`earn-detail-graph${chart && status === "ready" ? " has-scale" : ""}`}>
        <div className="earn-detail-chart" aria-busy={status === "loading"}>
          {status === "loading" ? (
            <div className="earn-detail-chart-loading" role="status" aria-label="그래프를 불러오는 중">
              <span className="earn-detail-spinner" />
            </div>
          ) : chart ? (
            <>
              <div className="earn-detail-yaxis" aria-hidden="true">
                <span className="earn-detail-yaxis-sizer">
                  {chart.ticks.map((tick) => (
                    <span key={tick.label}>{tick.label}</span>
                  ))}
                </span>
                {chart.ticks.map((tick) => (
                  <span key={tick.label} style={{ top: tick.y }}>
                    {tick.label}
                  </span>
                ))}
              </div>
              <div
                className="earn-detail-plot"
                onPointerMove={hoverChart}
                onPointerLeave={() => setHoverIndex(null)}
              >
                <svg
                  viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                  preserveAspectRatio="none"
                  role="img"
                  aria-label={`${selected.id} 공급 연 수익률 그래프`}
                >
                  <defs>
                    <linearGradient id={`earn-apy-fill-${product}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={toneColor} stopOpacity="0.28" />
                      <stop offset="100%" stopColor={toneColor} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {chart.ticks.map((tick) => (
                    <line
                      key={tick.label}
                      x1="0"
                      x2={CHART_WIDTH}
                      y1={tick.y}
                      y2={tick.y}
                      stroke="#e5e8eb"
                      strokeWidth="1"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  <path d={chart.area} fill={`url(#earn-apy-fill-${product})`} />
                  <path
                    d={chart.line}
                    fill="none"
                    stroke={toneColor}
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <span
                  className="earn-detail-last-dot"
                  style={{
                    left: `${(chart.last.x / CHART_WIDTH) * 100}%`,
                    top: `${(chart.last.y / CHART_HEIGHT) * 100}%`,
                    background: toneColor,
                  }}
                />
                {hover ? (
                  <>
                    <span
                      className="earn-detail-guide"
                      style={{ left: `${(hover.x / CHART_WIDTH) * 100}%` }}
                    />
                    <span
                      className="earn-detail-hover-dot"
                      style={{
                        left: `${(hover.x / CHART_WIDTH) * 100}%`,
                        top: `${(hover.y / CHART_HEIGHT) * 100}%`,
                        background: toneColor,
                      }}
                    />
                    <p
                      className={`earn-detail-tip${hover.y < 42 ? " is-below" : ""}${hover.x < 70 ? " is-start" : ""}${hover.x > CHART_WIDTH - 70 ? " is-end" : ""}`}
                      style={{
                        left: `${(hover.x / CHART_WIDTH) * 100}%`,
                        top: `${(hover.y / CHART_HEIGHT) * 100}%`,
                      }}
                    >
                      <span>{formatChartDate(hover.date)}</span>
                      <strong>
                        {product === "aave" ? "공급 연이율" : "연 수익률"} {formatPercent(hover.apy)}
                      </strong>
                    </p>
                  </>
                ) : null}
              </div>
            </>
          ) : (
            <p className="earn-detail-chart-status">{FAILED}</p>
          )}
        </div>
        <div className="earn-detail-axis">
          {selected.axis.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AaveYieldHero({
  apy,
  initialHistory,
}: {
  apy: string;
  initialHistory: ApyPoint[] | null;
}) {
  return <YieldHero apy={apy} initialHistory={initialHistory} product="aave" loadHistory={loadAaveApyHistory} />;
}
