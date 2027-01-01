import { createFileRoute } from '@tanstack/react-router'
import type { SubmitEvent } from 'react'
import { useExercises, type Exercise } from '../api/exercises'
import { useCreateWorkoutSet } from '../api/workoutSets'

export const Route = createFileRoute('/new')({
  component: NewPage,
})

function NewPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">記録する</h1>
      <WorkoutSetForm />
    </>
  )
}

const inputClass = 'mt-1 block min-h-12 w-full rounded-lg border border-line bg-surface px-3'

function WorkoutSetForm() {
  const exercises = useExercises()
  const createSet = useCreateWorkoutSet()

  if (exercises.isPending) return <p className="text-muted">読み込み中…</p>
  if (exercises.isError) {
    return (
      <p role="alert" className="text-danger">
        種目を読み込めませんでした。
      </p>
    )
  }

  // 続けて次のセットを記録できるよう、送信後も入力値は残す
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    createSet.mutate({
      performedOn: String(form.get('performedOn')),
      exerciseId: Number(form.get('exerciseId')),
      weightKg: Number(form.get('weightKg')),
      reps: Number(form.get('reps')),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <label className="block">
        日付
        <input type="date" name="performedOn" required defaultValue={today()} className={inputClass} />
      </label>
      <label className="block">
        種目
        <select name="exerciseId" required className={inputClass}>
          {/* 部位ごとに見出しを付けて、種目を探しやすくする */}
          {groupByMuscleGroup(exercises.data).map(([muscleGroupName, groupExercises]) => (
            <optgroup key={muscleGroupName} label={muscleGroupName}>
              {groupExercises.map((exercise) => (
                <option key={exercise.id} value={exercise.id}>
                  {exercise.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          重量 (kg)
          <input
            type="number"
            name="weightKg"
            required
            min="0"
            max="999.99"
            step="0.01"
            inputMode="decimal"
            className={inputClass}
          />
        </label>
        <label className="block">
          回数
          <input type="number" name="reps" required min="1" inputMode="numeric" className={inputClass} />
        </label>
      </div>
      <button
        type="submit"
        disabled={createSet.isPending}
        className="min-h-12 w-full rounded-lg bg-accent font-bold text-on-fill disabled:opacity-50"
      >
        記録する
      </button>
      <p role="status" className="text-muted">
        {createSet.isSuccess && '記録しました。'}
      </p>
      {createSet.isError && (
        <p role="alert" className="text-danger">
          記録できませんでした。
        </p>
      )}
    </form>
  )
}

// API の並び順（種目の id 順）を保ったまま、部位ごとにまとめる
function groupByMuscleGroup(exercises: Exercise[]): [string, Exercise[]][] {
  const groups = new Map<string, Exercise[]>()
  for (const exercise of exercises) {
    groups.set(exercise.muscleGroupName, [...(groups.get(exercise.muscleGroupName) ?? []), exercise])
  }
  return [...groups]
}

function today() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
