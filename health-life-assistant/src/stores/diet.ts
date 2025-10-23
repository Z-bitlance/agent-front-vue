import { defineStore } from 'pinia'
import { ref } from 'vue'
import { dietService, type FoodRecord } from '@/services/dietService'

export type NewFoodInput = Omit<FoodRecord, 'id' | 'createdAt' | 'updatedAt'>

export const useDietStore = defineStore('diet', () => {
  const records = ref<FoodRecord[]>([])
  const loading = ref(false)

  async function loadAll() {
    loading.value = true
    try {
      records.value = await dietService.getAllFoodRecords()
    } finally {
      loading.value = false
    }
  }

  async function add(record: NewFoodInput) {
    const payload: Omit<FoodRecord, 'id'> = {
      ...record,
      fiber: (record as any).fiber ?? 0
    }
    const created = await dietService.addFoodRecord(payload)
    records.value.unshift(created)
    return created
  }

  async function update(id: string, updates: Partial<FoodRecord>) {
    const updated = await dietService.updateFoodRecord(id, updates)
    const idx = records.value.findIndex(r => r.id === id)
    if (idx !== -1) records.value[idx] = updated
    return updated
  }

  async function remove(id: string) {
    const ok = await dietService.deleteFoodRecord(id)
    if (ok) {
      const idx = records.value.findIndex(r => r.id === id)
      if (idx !== -1) records.value.splice(idx, 1)
    }
    return ok
  }

  return {
    records,
    loading,
    loadAll,
    add,
    update,
    remove
  }
})





