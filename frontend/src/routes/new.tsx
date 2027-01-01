import { createFileRoute } from '@tanstack/react-router'
import { useState, type SubmitEvent } from 'react'
import { useExercises, type Exercise } from '../api/exercises'
import { useCreateWorkoutSet } from '../api/workoutSets'

export const Route = createFileRoute('/new')({
  component: NewPage,
})

function NewPage() {
  // 入力欄は広すぎると使いにくいので、画面全体が広くてもフォームは細いままにする
  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-2xl font-bold">記録する</h1>
      <WorkoutSetForm />
    </div>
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
      <WeightInput />
      <RepsInput />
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

const WEIGHT_STEPS = [1, 1.25, 2.5, 5, 10]

const stepButtonClass =
  'min-h-12 min-w-12 rounded-lg border border-line bg-surface text-xl font-bold hover:border-accent'

const stepOptionClass =
  'flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full border border-line text-sm tabular-nums text-muted hover:text-ink has-checked:border-accent has-checked:bg-accent-soft has-checked:font-bold has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent'

// ブラウザ標準の小さな上下ボタンは押しにくいので隠し、左右の ± ボタンを使う
const stepperInputClass =
  'block min-h-12 w-full min-w-0 flex-1 appearance-none rounded-lg border border-line bg-surface px-3 text-center text-lg font-bold tabular-nums [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'

type StepperProps = {
  id: string
  label: string
  unit: string
  step: number
  min: number
  max?: number
  inputStep: string
  inputMode: 'decimal' | 'numeric'
}

// 数値の入力欄と、その左右の ± ボタン。入力欄に直接打つこともできる
function Stepper({ id, label, unit, step, min, max = Infinity, inputStep, inputMode }: StepperProps) {
  const [value, setValue] = useState('')

  function changeBy(delta: number) {
    // 空のときは、増やすなら 0 から、減らすなら最小値にする
    const current = value === '' ? Math.max(0, min - step) : Number(value)
    const next = Math.min(max, Math.max(min, current + delta))
    // 小数の足し算の誤差（0.1 + 0.2 など）を消すため、小数第 2 位で丸める
    setValue(String(Math.round(next * 100) / 100))
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`${step} ${unit} 減らす`}
          onClick={() => changeBy(-step)}
          className={stepButtonClass}
        >
          −
        </button>
        <input
          id={id}
          type="number"
          name={id}
          required
          min={min}
          max={Number.isFinite(max) ? max : undefined}
          step={inputStep}
          inputMode={inputMode}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={stepperInputClass}
        />
        <button
          type="button"
          aria-label={`${step} ${unit} 増やす`}
          onClick={() => changeBy(step)}
          className={stepButtonClass}
        >
          ＋
        </button>
      </div>
    </div>
  )
}

function RepsInput() {
  return <Stepper id="reps" label="回数" unit="回" step={1} min={1} inputStep="1" inputMode="numeric" />
}

// 刻みを選んで ± ボタンで重量を変える
function WeightInput() {
  const [step, setStep] = useState(2.5)

  return (
    <div className="space-y-3">
      <Stepper
        id="weightKg"
        label="重量 (kg)"
        unit="kg"
        step={step}
        min={0}
        max={999.99}
        inputStep="0.01"
        inputMode="decimal"
      />
      <fieldset>
        <legend className="mb-1 text-sm text-muted">刻み (kg)</legend>
        <div className="flex gap-2">
          {WEIGHT_STEPS.map((value) => (
            <label key={value} className={stepOptionClass}>
              <input
                type="radio"
                name="weightStep"
                value={value}
                checked={step === value}
                onChange={() => setStep(value)}
                className="sr-only"
              />
              {value}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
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
