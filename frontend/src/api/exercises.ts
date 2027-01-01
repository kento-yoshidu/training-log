import { useQuery } from '@tanstack/react-query'
import { getJson } from './client'

export type Exercise = {
  id: number
  name: string
  muscleGroupId: number
  muscleGroupName: string
}

export function useExercises() {
  return useQuery({
    queryKey: ['exercises'],
    queryFn: () => getJson<Exercise[]>('/exercises'),
  })
}
