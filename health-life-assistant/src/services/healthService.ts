import { databaseService } from './database'

export interface HealthRecord {
  id: string
  weight: number
  height: number
  bmi: number
  bodyFat: number
  muscleMass: number
  date: string
  createdAt?: string
  updatedAt?: string
}

export interface HealthSummary {
  latest?: HealthRecord
  weightChange?: number
  bmiChange?: number
}

class HealthService {
  private readonly tableName = 'health_data'

  async addHealthRecord(record: Omit<HealthRecord, 'id' | 'bmi'>): Promise<HealthRecord> {
    const heightInMeters = record.height > 0 ? record.height / 100 : 0
    const bmi = heightInMeters > 0 ? parseFloat((record.weight / (heightInMeters * heightInMeters)).toFixed(1)) : 0
    return databaseService.create(this.tableName, { ...record, bmi })
  }

  async getAllHealthRecords(): Promise<HealthRecord[]> {
    return databaseService.getAll(this.tableName)
  }

  async getHealthRecordsByDate(date: string): Promise<HealthRecord[]> {
    return databaseService.query(this.tableName, (record: HealthRecord) => record.date === date)
  }

  async updateHealthRecord(id: string, updates: Partial<HealthRecord>): Promise<HealthRecord> {
    let payload: Partial<HealthRecord> = { ...updates }
    if ((updates.weight && updates.weight > 0) || (updates.height && updates.height > 0)) {
      const current = await databaseService.read(this.tableName, id)
      if (current) {
        const weight = updates.weight ?? current.weight
        const height = updates.height ?? current.height
        const h = height > 0 ? height / 100 : 0
        payload.bmi = h > 0 ? parseFloat((weight / (h * h)).toFixed(1)) : current.bmi
      }
    }
    return databaseService.update(this.tableName, id, payload)
  }

  async deleteHealthRecord(id: string): Promise<boolean> {
    return databaseService.delete(this.tableName, id)
  }

  async getWeightTrend(days: number = 30): Promise<{ dates: string[]; weights: number[]; bmis: number[] }> {
    const endDate = new Date().toISOString().split('T')[0]
    const startDate = new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const records = await databaseService.query(this.tableName, (record: HealthRecord) => record.date >= startDate && record.date <= endDate)
    const byDate: Record<string, HealthRecord | undefined> = {}
    for (let i = 0; i < days; i++) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      byDate[date] = undefined
    }
    records.forEach(r => {
      byDate[r.date] = r
    })
    const dates = Object.keys(byDate).sort()
    return {
      dates,
      weights: dates.map(d => byDate[d]?.weight ?? 0),
      bmis: dates.map(d => byDate[d]?.bmi ?? 0)
    }
  }

  async getSummary(): Promise<HealthSummary> {
    const list = (await this.getAllHealthRecords()).sort((a, b) => b.date.localeCompare(a.date))
    if (list.length === 0) return {}
    const latest = list[0]
    const previous = list[1]
    return {
      latest,
      weightChange: previous ? parseFloat((latest.weight - previous.weight).toFixed(1)) : 0,
      bmiChange: previous ? parseFloat((latest.bmi - previous.bmi).toFixed(1)) : 0
    }
  }
}

export const healthService = new HealthService()





