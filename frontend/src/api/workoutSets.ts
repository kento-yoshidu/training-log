import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteResource, getJson, postJson } from './client'

export type WorkoutSet = {
  id: number
  performedOn: string // YYYY-MM-DD
  exerciseId: number
  exerciseName: string
  weightKg: number
  reps: number
}

export type WorkoutSetInput = Pick<WorkoutSet, 'performedOn' | 'exerciseId' | 'weightKg' | 'reps'>

const queryKey = ['workout-sets']

// exerciseId を省略すると全種目を返す
export function useWorkoutSets(exerciseId?: number) {
  return useQuery({
    queryKey: [...queryKey, { exerciseId }],
    queryFn: () =>
      getJson<WorkoutSet[]>(exerciseId ? `/workout-sets?exerciseId=${exerciseId}` : '/workout-sets'),
  })
}

export function useCreateWorkoutSet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: WorkoutSetInput) => postJson('/workout-sets', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  })
}

export function useDeleteWorkoutSet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteResource(`/workout-sets/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  })
}
