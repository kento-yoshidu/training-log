import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export type WorkoutSet = {
  id: number
  performedOn: string // YYYY-MM-DD
  exerciseId: number
  exerciseName: string
  weightKg: number
  reps: number
}

export type WorkoutSetInput = Pick<WorkoutSet, 'performedOn' | 'exerciseId' | 'weightKg' | 'reps'>

// TODO: backend の API ができたら、このモックを fetch に置き換える（リロードすると初期状態に戻る）
const exerciseNames: Record<number, string> = { 1: 'ダンベルプレス', 2: 'ナローベンチプレス' }

let mockSets: WorkoutSet[] = [
  { performedOn: '2026-12-14', exerciseId: 1, weightKg: 22, reps: 10 },
  { performedOn: '2026-12-14', exerciseId: 1, weightKg: 22, reps: 8 },
  { performedOn: '2026-12-17', exerciseId: 2, weightKg: 50, reps: 10 },
  { performedOn: '2026-12-17', exerciseId: 2, weightKg: 52.5, reps: 8 },
  { performedOn: '2026-12-17', exerciseId: 2, weightKg: 52.5, reps: 6 },
  { performedOn: '2026-12-19', exerciseId: 1, weightKg: 24, reps: 10 },
  { performedOn: '2026-12-19', exerciseId: 1, weightKg: 24, reps: 8 },
  { performedOn: '2026-12-19', exerciseId: 2, weightKg: 52.5, reps: 8 },
].map((set, index) => ({ ...set, id: index + 1, exerciseName: exerciseNames[set.exerciseId] }))

let nextId = mockSets.length + 1

async function fetchWorkoutSets(): Promise<WorkoutSet[]> {
  // 新しい日付が先、同じ日の中は記録した順
  return [...mockSets].sort((a, b) => b.performedOn.localeCompare(a.performedOn) || a.id - b.id)
}

async function createWorkoutSet(input: WorkoutSetInput): Promise<void> {
  const exerciseName = exerciseNames[input.exerciseId] ?? `種目 ${input.exerciseId}`
  mockSets = [...mockSets, { ...input, id: nextId++, exerciseName }]
}

async function deleteWorkoutSet(id: number): Promise<void> {
  mockSets = mockSets.filter((set) => set.id !== id)
}

const queryKey = ['workout-sets']

export function useWorkoutSets() {
  return useQuery({ queryKey, queryFn: fetchWorkoutSets })
}

export function useCreateWorkoutSet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createWorkoutSet,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  })
}

export function useDeleteWorkoutSet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteWorkoutSet,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  })
}
