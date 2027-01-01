import { createFileRoute, Link } from '@tanstack/react-router'
import { useExercises } from '../api/exercises'
import { useDeleteWorkoutSet, useWorkoutSets, type WorkoutSet } from '../api/workoutSets'

type HistorySearch = { exerciseId?: number }

export const Route = createFileRoute('/')({
  // 選んだ種目を URL に持たせる（/?exerciseId=1）。不正な値は無視して全件表示にする
  validateSearch: (search: Record<string, unknown>): HistorySearch => {
    const exerciseId = Number(search.exerciseId)
    return { exerciseId: Number.isInteger(exerciseId) && exerciseId > 0 ? exerciseId : undefined }
  },
  component: HistoryPage,
})

function HistoryPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">履歴</h1>
      <ExerciseFilter />
      <History />
    </>
  )
}

const filterClass =
  'flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:bg-accent-soft aria-[current=page]:font-bold aria-[current=page]:text-ink'

function ExerciseFilter() {
  const { data } = useExercises()

  // 種目が取得できなくても履歴は見られるので、切り替えだけを隠す
  if (!data) return null
  return (
    <nav aria-label="種目で絞り込む" className="mb-8 flex flex-wrap gap-2">
      <Link to="/" search={{}} activeOptions={{ exact: true }} className={filterClass}>
        すべて
      </Link>
      {data.map((exercise) => (
        <Link
          key={exercise.id}
          to="/"
          search={{ exerciseId: exercise.id }}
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
  const { exerciseId } = Route.useSearch()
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
function formatVolume(sets: WorkoutSet[]) {
  const volume = sets.reduce((sum, set) => sum + set.weightKg * set.reps, 0)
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
