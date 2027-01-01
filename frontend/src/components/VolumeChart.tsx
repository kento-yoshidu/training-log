import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'

export type VolumePoint = {
  date: string // YYYY-MM-DD
  volume: number
}

const HEIGHT = 240
const MARGIN = { top: 16, right: 64, bottom: 32 }
// 縦軸の目盛りの幅。スライドしても流れないよう、グラフ本体とは別に描く
const AXIS_WIDTH = 52
// 最初の点と、その下の年付きの日付（2026/11/1）が左端で切れないための余白
const PAD_LEFT = 40
// 一度に見せる期間。これより長い記録は横にスライドして見る
const VISIBLE_DAYS = 90
const DAY = 24 * 60 * 60 * 1000
const MIN_LABEL_GAP = 72
// 移動平均は、直近 7 回分（記録した日 7 日分）の合計重量の平均
export const MOVING_AVERAGE_SPAN = 7

// 日ごとの合計重量の折れ線グラフ。点は日付の間隔どおりに並べる
export function VolumeChart({ points, label }: { points: VolumePoint[]; label: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ startX: number; startScroll: number } | null>(null)
  const width = useWidth(containerRef)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [scrollLeft, setScrollLeft] = useState(0)

  const viewportWidth = Math.max(0, width - AXIS_WIDTH)
  const visiblePlotWidth = Math.max(0, viewportWidth - PAD_LEFT - MARGIN.right)
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom

  const times = points.map((point) => toTime(point.date))
  const minTime = Math.min(...times)
  const maxTime = Math.max(...times)
  const spanDays = (maxTime - minTime) / DAY
  // 90 日以内なら幅いっぱいに収め、それより長ければ 90 日分の幅を基準に横へ伸ばす
  const scrollable = spanDays > VISIBLE_DAYS
  const plotWidth = scrollable ? (spanDays / VISIBLE_DAYS) * visiblePlotWidth : visiblePlotWidth
  const contentWidth = PAD_LEFT + plotWidth + MARGIN.right
  // 1 日分しかないときは真ん中に置く
  const x = (time: number) =>
    PAD_LEFT + (maxTime === minTime ? plotWidth / 2 : ((time - minTime) / (maxTime - minTime)) * plotWidth)

  // 縦軸は全期間の最大値で固定する。スライドしても目盛りが変わらないので、時期どうしを比べられる
  const yTicks = niceTicks(Math.max(...points.map((point) => point.volume)))
  const yMax = yTicks[yTicks.length - 1]
  const y = (volume: number) => MARGIN.top + plotHeight - (volume / yMax) * plotHeight

  const averages = movingAverages(
    points.map((point) => point.volume),
    MOVING_AVERAGE_SPAN,
  )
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

  const xLabels = pickXLabels(
    coords.map((c) => c.cx),
    times.map((time) => new Date(time).getFullYear()),
  )
  const last = coords[coords.length - 1]
  const active = activeIndex === null ? null : coords[activeIndex]

  // 表示したときと種目を切り替えたときは、最新（右端）を見せる
  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    scroller.scrollLeft = scroller.scrollWidth
    setScrollLeft(scroller.scrollLeft)
  }, [label, points.length, viewportWidth])

  // ポインタに一番近い日付を選ぶ（線に正確に乗せなくてよい）
  function selectNearest(clientX: number, svg: SVGSVGElement) {
    const pointerX = clientX - svg.getBoundingClientRect().left
    let nearest = 0
    for (let i = 1; i < coords.length; i++) {
      if (Math.abs(coords[i].cx - pointerX) < Math.abs(coords[nearest].cx - pointerX)) nearest = i
    }
    setActiveIndex(nearest)
  }

  // マウスはドラッグで横にスライドする。タッチは標準のスクロールに任せる
  function handlePointerDown(event: PointerEvent<SVGRectElement>) {
    if (event.pointerType === 'mouse' && scrollable && scrollerRef.current) {
      event.currentTarget.setPointerCapture(event.pointerId)
      dragRef.current = { startX: event.clientX, startScroll: scrollerRef.current.scrollLeft }
      return
    }
    selectNearest(event.clientX, event.currentTarget.ownerSVGElement!)
  }

  function handlePointerMove(event: PointerEvent<SVGRectElement>) {
    const drag = dragRef.current
    if (drag && scrollerRef.current) {
      scrollerRef.current.scrollLeft = drag.startScroll - (event.clientX - drag.startX)
      setActiveIndex(null)
      return
    }
    selectNearest(event.clientX, event.currentTarget.ownerSVGElement!)
  }

  function endDrag() {
    dragRef.current = null
  }

  // キーボードでも左右キーで日付を移動できる。選んだ点が見えるようにスライドする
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
      const index = moves[event.key]
      setActiveIndex(index)
      const scroller = scrollerRef.current
      const cx = coords[index].cx
      if (
        scroller &&
        (cx < scroller.scrollLeft + PAD_LEFT || cx > scroller.scrollLeft + viewportWidth - MARGIN.right)
      ) {
        scroller.scrollLeft = cx - viewportWidth / 2
      }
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
      className="rounded-lg"
    >
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 text-xs text-muted">
        {/* 線が 2 本あるので、色だけに頼らないよう凡例を出す */}
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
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
        {scrollable && <p>ドラッグか横スクロールで過去の記録を表示</p>}
      </div>

      {width > 0 && (
        <div className="relative flex">
          <svg width={AXIS_WIDTH} height={HEIGHT} className="block shrink-0" aria-hidden="true">
            {yTicks.map((tick) => (
              <text
                key={tick}
                x={AXIS_WIDTH - 8}
                y={y(tick)}
                textAnchor="end"
                dominantBaseline="middle"
                fill="var(--text-muted)"
                className="text-xs tabular-nums"
              >
                {tick.toLocaleString('ja-JP')}
              </text>
            ))}
          </svg>

          <div
            ref={scrollerRef}
            onScroll={(event) => setScrollLeft(event.currentTarget.scrollLeft)}
            className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden [scrollbar-width:thin]"
          >
            <svg
              width={contentWidth}
              height={HEIGHT}
              className={`block select-none ${scrollable ? 'cursor-grab active:cursor-grabbing' : ''}`}
              aria-hidden="true"
            >
              {yTicks.map((tick) => (
                <line
                  key={tick}
                  x1={0}
                  x2={PAD_LEFT + plotWidth}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
              ))}
              {xLabels.map(({ index, withYear }) => (
                <text
                  key={index}
                  x={coords[index].cx}
                  y={baseline + 20}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  className="text-xs tabular-nums"
                >
                  {formatShortDate(points[index].date, withYear)}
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
                x={0}
                y={MARGIN.top}
                width={contentWidth}
                height={plotHeight}
                fill="transparent"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onPointerLeave={() => {
                  if (!dragRef.current) setActiveIndex(null)
                }}
              />
            </svg>
          </div>

          {active && (
            <div
              className="pointer-events-none absolute top-0 rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-md"
              style={tooltipPosition(AXIS_WIDTH + active.cx - scrollLeft, width)}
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

// 横軸のラベルは、重ならない間隔をあけて左から選ぶ。最後の日は必ず出す
// 最初のラベルと、年が変わったところには年も付ける
function pickXLabels(xs: number[], years: number[]): { index: number; withYear: boolean }[] {
  const picked: number[] = []
  xs.forEach((cx, index) => {
    if (picked.length === 0 || cx - xs[picked[picked.length - 1]] >= MIN_LABEL_GAP) picked.push(index)
  })
  const lastIndex = xs.length - 1
  if (picked[picked.length - 1] !== lastIndex) {
    if (picked.length > 1 && xs[lastIndex] - xs[picked[picked.length - 1]] < MIN_LABEL_GAP) picked.pop()
    picked.push(lastIndex)
  }
  return picked.map((index, i) => ({ index, withYear: i === 0 || years[index] !== years[picked[i - 1]] }))
}

function tooltipPosition(px: number, width: number) {
  // 右半分では左側に出して、はみ出さないようにする
  return px > width / 2 ? { right: width - px + 12 } : { left: px + 12 }
}

function toTime(date: string) {
  return new Date(`${date}T00:00:00`).getTime()
}

function formatVolume(volume: number) {
  return `${volume.toLocaleString('ja-JP', { maximumFractionDigits: 2 })} kg`
}

function formatShortDate(date: string, withYear: boolean) {
  const d = new Date(`${date}T00:00:00`)
  const monthDay = `${d.getMonth() + 1}/${d.getDate()}`
  return withYear ? `${d.getFullYear()}/${monthDay}` : monthDay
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
