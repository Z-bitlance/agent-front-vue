import { defineStore } from 'pinia'
import { ref } from 'vue'
import { healthService, type HealthRecord, type HealthSummary } from '@/services/healthService'

export const useHealthStore = defineStore('health', () => {
  const records = ref<HealthRecord[]>([])
  const summary = ref<HealthSummary>({})
  const loading = ref(false)

  async function loadAll() {
    loading.value = true
    try {
      records.value = await healthService.getAllHealthRecords()
      summary.value = await healthService.getSummary()
    } finally {
      loading.value = false
    }
  }

  async function add(record: Omit<HealthRecord, 'id' | 'bmi' | 'createdAt' | 'updatedAt'>) {
    const created = await healthService.addHealthRecord(record)
    records.value.unshift(created)
    summary.value = await healthService.getSummary()
    return created
  }

  async function update(id: string, updates: Partial<HealthRecord>) {
    const updated = await healthService.updateHealthRecord(id, updates)
    const idx = records.value.findIndex(r => r.id === id)
    if (idx !== -1) records.value[idx] = updated
    summary.value = await healthService.getSummary()
    return updated
  }

  async function remove(id: string) {
    const ok = await healthService.deleteHealthRecord(id)
    if (ok) {
      const idx = records.value.findIndex(r => r.id === id)
      if (idx !== -1) records.value.splice(idx, 1)
      summary.value = await healthService.getSummary()
    }
    return ok
  }

  return {
    records,
    summary,
    loading,
    loadAll,
    add,
    update,
    remove
  }
})





