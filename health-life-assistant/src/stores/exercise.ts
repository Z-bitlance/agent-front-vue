import { defineStore } from 'pinia'
import { ref } from 'vue'
import { exerciseService, type ExerciseRecord, type ExercisePlan } from '@/services/exerciseService'

export const useExerciseStore = defineStore('exercise', () => {
  const records = ref<ExerciseRecord[]>([])
  const plans = ref<ExercisePlan[]>([])
  const loading = ref(false)

  async function loadAll() {
    loading.value = true
    try {
      records.value = await exerciseService.getAllExerciseRecords()
      plans.value = await exerciseService.getAllExercisePlans()
    } finally {
      loading.value = false
    }
  }

  async function addRecord(record: Omit<ExerciseRecord, 'id' | 'createdAt' | 'updatedAt'>) {
    const created = await exerciseService.addExerciseRecord(record)
    records.value.unshift(created)
    return created
  }

  async function updateRecord(id: string, updates: Partial<ExerciseRecord>) {
    const updated = await exerciseService.updateExerciseRecord(id, updates)
    const idx = records.value.findIndex(r => r.id === id)
    if (idx !== -1) records.value[idx] = updated
    return updated
  }

  async function removeRecord(id: string) {
    const ok = await exerciseService.deleteExerciseRecord(id)
    if (ok) {
      const idx = records.value.findIndex(r => r.id === id)
      if (idx !== -1) records.value.splice(idx, 1)
    }
    return ok
  }

  async function addPlan(plan: Omit<ExercisePlan, 'id' | 'createdAt' | 'updatedAt'>) {
    const created = await exerciseService.addExercisePlan(plan)
    plans.value.unshift(created)
    return created
  }

  async function updatePlan(id: string, updates: Partial<ExercisePlan>) {
    const updated = await exerciseService.updateExercisePlan(id, updates)
    const idx = plans.value.findIndex(p => p.id === id)
    if (idx !== -1) plans.value[idx] = updated
    return updated
  }

  async function removePlan(id: string) {
    const ok = await exerciseService.deleteExercisePlan(id)
    if (ok) {
      const idx = plans.value.findIndex(p => p.id === id)
      if (idx !== -1) plans.value.splice(idx, 1)
    }
    return ok
  }

  return {
    records,
    plans,
    loading,
    loadAll,
    addRecord,
    updateRecord,
    removeRecord,
    addPlan,
    updatePlan,
    removePlan
  }
})





