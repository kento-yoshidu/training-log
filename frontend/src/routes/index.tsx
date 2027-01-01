import { createFileRoute, Link } from '@tanstack/react-router'
import { useExercises } from '../api/exercises'
import { VolumeChart, type VolumePoint } from '../components/VolumeChart'
import { useDeleteWorkoutSet, useWorkoutSets, type WorkoutSet } from '../api/workoutSets'

type HistorySearch = { exerciseId?: number; view?: 'chart' }

export const Route = createFileRoute('/')({
  // 選んだ種目と表示方法を URL に持たせる（/?exerciseId=1&view=chart）。不正な値は無視して全件・一覧表示にする
  validateSearch: (search: Record<string, unknown>): HistorySearch => {
    const exerciseId = Number(search.exerciseId)
    return {
      exerciseId: Number.isInteger(exerciseId) && exerciseId > 0 ? exerciseId : undefined,
      view: search.view === 'chart' ? 'chart' : undefined,
    }
  },
  component: HistoryPage,
})

function HistoryPage() {
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">履歴</h1>
        <ViewToggle />
      </div>
      <ExerciseFilter />
      <History />
    </>
  )
}

const filterClass =
  'flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:bg-accent-soft aria-[current=page]:font-bold aria-[current=page]:text-ink'

const toggleClass =
  'flex min-h-10 items-center rounded-md px-3 text-sm text-muted hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:font-bold aria-[current=page]:text-ink aria-[current=page]:shadow-sm'

// 一覧とグラフの切り替え。選んでいる種目はそのまま残す
function ViewToggle() {
  return (
    <nav aria-label="表示の切り替え" className="flex gap-1 rounded-lg border border-line p-1">
      <Link
        to="/"
        search={(prev) => ({ ...prev, view: undefined })}
        activeOptions={{ exact: true }}
        className={toggleClass}
      >
        一覧
      </Link>
      <Link
        to="/"
        search={(prev) => ({ ...prev, view: 'chart' as const })}
        activeOptions={{ exact: true }}
        className={toggleClass}
      >
        グラフ
      </Link>
    </nav>
  )
}

function ExerciseFilter() {
  const { data } = useExercises()

  // 種目が取得できなくても履歴は見られるので、切り替えだけを隠す
  if (!data) return null
  return (
    <nav aria-label="種目で絞り込む" className="mb-8 flex flex-wrap gap-2">
      <Link to="/" search={(prev) => ({ view: prev.view })} activeOptions={{ exact: true }} className={filterClass}>
        すべて
      </Link>
      {data.map((exercise) => (
        <Link
          key={exercise.id}
          to="/"
          search={(prev) => ({ ...prev, exerciseId: exercise.id })}
          activeOptions={{ exact: true }}
          className={filterClass}
        >
          {exercise.name}
        </Link>
      ))}
    </nav>
  )
}

function History() {
  const { exerciseId, view } = Route.useSearch()
  const { data, isPending, isError } = useWorkoutSets(exerciseId)

  if (isPending) return <p className="text-muted">読み込み中…</p>
  if (isError) {
    return (
      <p role="alert" className="text-danger">
        履歴を読み込めませんでした。
      </p>
    )
  }
  if (data.length === 0 && exerciseId) {
    return <p className="text-muted">この種目の記録はまだありません。</p>
  }
  if (data.length === 0) {
    return (
      <p className="text-muted">
        まだ記録がありません。
        <Link to="/new" className="text-accent underline">
          最初のセットを記録する
        </Link>
      </p>
    )
  }

  if (view === 'chart') return <VolumeChartSection sets={data} exerciseName={exerciseId ? data[0].exerciseName : undefined} />

  // 並び順と種目の絞り込みは API に任せ、ここでは日付 → 種目の順にまとめるだけ
  return (
    <div className="space-y-8">
      {groupBy(data, (set) => set.performedOn).map(([date, sets]) => (
        <section key={date}>
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <h2 className="font-bold">
              <time dateTime={date}>{formatDate(date)}</time>
            </h2>
            {/* 1 種目だけのときは種目の計と同じ値になるので出さない */}
            {!exerciseId && <p className="font-bold tabular-nums">合計 {formatVolume(sets)}</p>}
          </div>
          <div className="space-y-3">
            {groupBy(sets, (set) => set.exerciseId).map(([exerciseId, exerciseSets]) => (
              <ExerciseCard key={exerciseId} sets={exerciseSets} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

// 種目を選んでいればその種目の、選んでいなければ全種目の、日ごとの合計重量
function VolumeChartSection({ sets, exerciseName }: { sets: WorkoutSet[]; exerciseName?: string }) {
  const points: VolumePoint[] = groupBy(sets, (set) => set.performedOn)
    .map(([date, daySets]) => ({ date, volume: sumVolume(daySets) }))
    .sort((a, b) => a.date.localeCompare(b.date))
  const label = `日ごとの合計重量（${exerciseName ?? '全種目'}）`

  return (
    <section className="rounded-lg border border-line bg-surface px-2 pt-4 pb-2">
      <h2 className="mb-2 px-2 font-bold">{label}</h2>
      <VolumeChart points={points} label={label} />
    </section>
  )
}

function ExerciseCard({ sets }: { sets: WorkoutSet[] }) {
  const deleteSet = useDeleteWorkoutSet()
  // 記録には部位がないので、種目一覧（取得済みのキャッシュ）から探す
  const { data: exercises } = useExercises()
  const muscleGroupName = exercises?.find((exercise) => exercise.id === sets[0].exerciseId)?.muscleGroupName

  function handleDelete(set: WorkoutSet) {
    if (window.confirm(`${set.exerciseName} ${set.weightKg} kg × ${set.reps} 回を削除しますか？`)) {
      deleteSet.mutate(set.id)
    }
  }

  return (
    <div className="rounded-lg border border-line bg-surface px-4 pt-3 pb-1">
      <div className="flex items-baseline justify-between gap-4 text-sm text-muted">
        <h3 className="flex items-center gap-2">
          {sets[0].exerciseName}
          {muscleGroupName && (
            <span className="rounded-full bg-accent-soft px-2 text-xs text-ink">{muscleGroupName}</span>
          )}
        </h3>
        <p className="tabular-nums">計 {formatVolume(sets)}</p>
      </div>
      <ol className="divide-y divide-line">
        {sets.map((set, index) => (
          <li key={set.id} className="flex items-center gap-4 tabular-nums">
            <span className="w-4 text-sm text-muted">{index + 1}</span>
            <span className="flex-1">
              <span className="text-lg font-bold">{set.weightKg}</span> kg ×{' '}
              <span className="text-lg font-bold">{set.reps}</span> 回
            </span>
            <button
              type="button"
              aria-label={`${set.exerciseName} ${index + 1} セット目を削除`}
              disabled={deleteSet.isPending}
              onClick={() => handleDelete(set)}
              className="min-h-11 px-2 text-sm text-muted hover:text-danger disabled:opacity-50"
            >
              削除
            </button>
          </li>
        ))}
      </ol>
      {deleteSet.isError && (
        <p role="alert" className="pb-2 text-sm text-danger">
          削除できませんでした。
        </p>
      )}
    </div>
  )
}

function groupBy<T, K>(items: T[], getKey: (item: T) => K): [K, T[]][] {
  const groups = new Map<K, T[]>()
  for (const item of items) {
    const key = getKey(item)
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups]
}

// 総重量 = 重量 × 回数 の合計。重量は入力値のまま使う（ダンベルでも 2 倍にしない）
function sumVolume(sets: WorkoutSet[]) {
  return sets.reduce((sum, set) => sum + set.weightKg * set.reps, 0)
}

function formatVolume(sets: WorkoutSet[]) {
  const volume = sumVolume(sets)
  return `${volume.toLocaleString('ja-JP', { maximumFractionDigits: 2 })} kg`
}

const dateFormat = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
})

function formatDate(date: string) {
  // 時刻を付けないと UTC として解釈され、日付がずれることがある
  return dateFormat.format(new Date(`${date}T00:00:00`))
}
