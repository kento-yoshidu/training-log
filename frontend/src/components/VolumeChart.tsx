import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'

export type VolumePoint = {
  date: string // YYYY-MM-DD
  volume: number
}

const HEIGHT = 240
const MARGIN = { top: 16, right: 64, bottom: 32, left: 52 }
// 移動平均は、直近 7 回分（記録した日 7 日分）の合計重量の平均
export const MOVING_AVERAGE_SPAN = 7

// 日ごとの合計重量の折れ線グラフ。点は日付の間隔どおりに並べる
export function VolumeChart({ points, label }: { points: VolumePoint[]; label: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const width = useWidth(containerRef)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right)
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom

  const times = points.map((point) => toTime(point.date))
  const minTime = Math.min(...times)
  const maxTime = Math.max(...times)
  // 1 日分しかないときは真ん中に置く
  const x = (time: number) =>
    MARGIN.left + (maxTime === minTime ? plotWidth / 2 : ((time - minTime) / (maxTime - minTime)) * plotWidth)

  const yTicks = niceTicks(Math.max(...points.map((point) => point.volume)))
  const yMax = yTicks[yTicks.length - 1]
  const y = (volume: number) => MARGIN.top + plotHeight - (volume / yMax) * plotHeight

  const averages = movingAverages(points.map((point) => point.volume), MOVING_AVERAGE_SPAN)
  const coords = points.map((point, index) => ({
    ...point,
    average: averages[index],
    cx: x(times[index]),
    cy: y(point.volume),
  }))
  const linePath = toPath(coords.map((c) => [c.cx, c.cy]))
  // 7 回分そろった日から線を引く。それより前は平均が取れないので描かない
  const averagePath = toPath(
    coords.flatMap((c) => (c.average === null ? [] : [[c.cx, y(c.average)] as [number, number]])),
  )
  const hasAverage = averages.some((average) => average !== null)
  const baseline = MARGIN.top + plotHeight
  const areaPath =
    coords.length > 1
      ? `${linePath} L${coords[coords.length - 1].cx},${baseline} L${coords[0].cx},${baseline} Z`
      : ''

  const xTickIndexes = pickXTicks(points.length, Math.max(2, Math.floor(plotWidth / 72)))
  const last = coords[coords.length - 1]
  const active = activeIndex === null ? null : coords[activeIndex]

  // ポインタに一番近い日付を選ぶ（線に正確に乗せなくてよい）
  function handlePointerMove(event: PointerEvent<SVGRectElement>) {
    const rect = event.currentTarget.ownerSVGElement!.getBoundingClientRect()
    const pointerX = event.clientX - rect.left
    let nearest = 0
    for (let i = 1; i < coords.length; i++) {
      if (Math.abs(coords[i].cx - pointerX) < Math.abs(coords[nearest].cx - pointerX)) nearest = i
    }
    setActiveIndex(nearest)
  }

  // キーボードでも左右キーで日付を移動できる
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const lastIndex = coords.length - 1
    const moves: Record<string, number> = {
      ArrowLeft: Math.max(0, (activeIndex ?? lastIndex + 1) - 1),
      ArrowRight: Math.min(lastIndex, (activeIndex ?? -1) + 1),
      Home: 0,
      End: lastIndex,
    }
    if (event.key in moves) {
      event.preventDefault()
      setActiveIndex(moves[event.key])
    } else if (event.key === 'Escape') {
      setActiveIndex(null)
    }
  }

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="group"
      aria-label={`${label}の折れ線グラフ。左右キーで日付を移動`}
      onKeyDown={handleKeyDown}
      onBlur={() => setActiveIndex(null)}
      className="relative rounded-lg"
    >
      {/* 線が 2 本あるので、色だけに頼らないよう凡例を出す */}
      <ul className="mb-1 flex flex-wrap gap-x-4 gap-y-1 px-2 text-xs text-muted">
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-0.5 w-4 rounded-full bg-series-1" />
          合計重量
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-0.5 w-4 rounded-full bg-series-2" />
          {hasAverage
            ? `移動平均（${MOVING_AVERAGE_SPAN} 回）`
            : `移動平均（${MOVING_AVERAGE_SPAN} 回分たまると表示）`}
        </li>
      </ul>
      {width > 0 && (
        <svg width={width} height={HEIGHT} className="block touch-pan-y select-none" aria-hidden="true">
          {yTicks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={MARGIN.left + plotWidth}
                y1={y(tick)}
                y2={y(tick)}
                stroke="var(--border)"
                strokeWidth={1}
              />
              <text
                x={MARGIN.left - 8}
                y={y(tick)}
                textAnchor="end"
                dominantBaseline="middle"
                fill="var(--text-muted)"
                className="text-xs tabular-nums"
              >
                {tick.toLocaleString('ja-JP')}
              </text>
            </g>
          ))}
          {xTickIndexes.map((index) => (
            <text
              key={index}
              x={coords[index].cx}
              y={baseline + 20}
              textAnchor="middle"
              fill="var(--text-muted)"
              className="text-xs tabular-nums"
            >
              {formatShortDate(points[index].date)}
            </text>
          ))}

          {areaPath && <path d={areaPath} fill="var(--series-1)" fillOpacity={0.1} />}
          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--series-1)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}
          {hasAverage && (
            <path
              d={averagePath}
              fill="none"
              stroke="var(--series-2)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {active && (
            <line
              x1={active.cx}
              x2={active.cx}
              y1={MARGIN.top}
              y2={baseline}
              stroke="var(--text-muted)"
              strokeWidth={1}
            />
          )}
          {coords.map((c, index) => (
            <circle
              key={c.date}
              cx={c.cx}
              cy={c.cy}
              r={index === activeIndex ? 6 : 4}
              fill="var(--series-1)"
              stroke="var(--raised)"
              strokeWidth={2}
            />
          ))}

          {/* 最新の値だけ線の端に直接書く。ほかの値は目盛りとツールチップで読む */}
          <text
            x={last.cx + 10}
            y={last.cy}
            dominantBaseline="middle"
            fill="var(--text)"
            className="text-xs font-bold tabular-nums"
          >
            {formatVolume(last.volume)}
          </text>

          <rect
            x={MARGIN.left - 16}
            y={MARGIN.top}
            width={plotWidth + 32}
            height={plotHeight}
            fill="transparent"
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerMove}
            onPointerLeave={() => setActiveIndex(null)}
          />
        </svg>
      )}

      {active && (
        <div
          className="pointer-events-none absolute top-0 rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-md"
          style={tooltipPosition(active.cx, width)}
        >
          <p className="text-muted">{formatLongDate(active.date)}</p>
          <p className="flex items-center gap-2 font-bold tabular-nums">
            <span aria-hidden="true" className="inline-block h-0.5 w-3 rounded-full bg-series-1" />
            合計 {formatVolume(active.volume)}
          </p>
          {active.average !== null && (
            <p className="flex items-center gap-2 tabular-nums">
              <span aria-hidden="true" className="inline-block h-0.5 w-3 rounded-full bg-series-2" />
              移動平均 {formatVolume(active.average)}
            </p>
          )}
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        {active &&
          `${formatLongDate(active.date)} 合計 ${formatVolume(active.volume)}` +
            (active.average === null ? '' : ` 移動平均 ${formatVolume(active.average)}`)}
      </p>
    </div>
  )
}

// 直近 span 個の平均。span 個そろう前は null
function movingAverages(values: number[], span: number): (number | null)[] {
  return values.map((_, index) => {
    if (index < span - 1) return null
    const window = values.slice(index - span + 1, index + 1)
    return window.reduce((sum, value) => sum + value, 0) / span
  })
}

function toPath(points: [number, number][]) {
  return points.map(([px, py], index) => `${index === 0 ? 'M' : 'L'}${px},${py}`).join(' ')
}

function useWidth(ref: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    // 最初の幅はすぐ測る。ResizeObserver の最初の通知を待つと、その間グラフが描かれない
    setWidth(element.getBoundingClientRect().width)
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return width
}

// 0 から始まる、切りのよい目盛り（4 本前後）
function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1]
  const raw = max / 4
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((candidate) => candidate >= raw)!
  const count = Math.ceil(max / step)
  return Array.from({ length: count + 1 }, (_, i) => Math.round(i * step * 100) / 100)
}

// 横軸のラベルは幅に収まる数だけ、最初と最後を含めて等間隔に選ぶ
function pickXTicks(length: number, maxTicks: number): number[] {
  if (length <= maxTicks) return Array.from({ length }, (_, i) => i)
  const indexes = Array.from({ length: maxTicks }, (_, i) => Math.round((i * (length - 1)) / (maxTicks - 1)))
  return [...new Set(indexes)]
}

function tooltipPosition(cx: number, width: number) {
  // 右半分では左側に出して、はみ出さないようにする
  return cx > width / 2 ? { right: width - cx + 12 } : { left: cx + 12 }
}

function toTime(date: string) {
  return new Date(`${date}T00:00:00`).getTime()
}

function formatVolume(volume: number) {
  return `${volume.toLocaleString('ja-JP', { maximumFractionDigits: 2 })} kg`
}

function formatShortDate(date: string) {
  const d = new Date(`${date}T00:00:00`)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

const longDateFormat = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
})

function formatLongDate(date: string) {
  return longDateFormat.format(new Date(`${date}T00:00:00`))
}
