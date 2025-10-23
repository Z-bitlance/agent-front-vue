import { databaseService } from './database'

export interface ExerciseRecord {
  id: string
  name: string
  type: string
  duration: number
  calories: number
  intensity: 'low' | 'medium' | 'high'
  date: string
  completed: boolean
  createdAt?: string
  updatedAt?: string
}

export interface ExercisePlan {
  id: string
  name: string
  exercises: string[]
  schedule: 'daily' | 'weekly'
  reminderTime?: string
  active: boolean
  createdAt?: string
  updatedAt?: string
}

export interface ExerciseSummary {
  totalDuration: number
  totalCalories: number
  completedSessions: number
  averageIntensity: string
}

class ExerciseService {
  private readonly recordTableName = 'exercises'
  private readonly planTableName = 'exercise_plans'

  // 运动记录相关方法
  async addExerciseRecord(record: Omit<ExerciseRecord, 'id'>): Promise<ExerciseRecord> {
    try {
      return await databaseService.create(this.recordTableName, record)
    } catch (error) {
      console.error('添加运动记录失败:', error)
      throw error
    }
  }

  async getAllExerciseRecords(): Promise<ExerciseRecord[]> {
    try {
      return await databaseService.getAll(this.recordTableName)
    } catch (error) {
      console.error('获取运动记录失败:', error)
      return []
    }
  }

  async getExerciseRecordsByDate(date: string): Promise<ExerciseRecord[]> {
    try {
      return await databaseService.query(this.recordTableName, (record: ExerciseRecord) => 
        record.date === date
      )
    } catch (error) {
      console.error('获取日期运动记录失败:', error)
      return []
    }
  }

  async getExerciseRecordsByDateRange(startDate: string, endDate: string): Promise<ExerciseRecord[]> {
    try {
      return await databaseService.query(this.recordTableName, (record: ExerciseRecord) => 
        record.date >= startDate && record.date <= endDate
      )
    } catch (error) {
      console.error('获取日期范围运动记录失败:', error)
      return []
    }
  }

  async updateExerciseRecord(id: string, updates: Partial<ExerciseRecord>): Promise<ExerciseRecord> {
    try {
      return await databaseService.update(this.recordTableName, id, updates)
    } catch (error) {
      console.error('更新运动记录失败:', error)
      throw error
    }
  }

  async deleteExerciseRecord(id: string): Promise<boolean> {
    try {
      return await databaseService.delete(this.recordTableName, id)
    } catch (error) {
      console.error('删除运动记录失败:', error)
      throw error
    }
  }

  // 运动计划相关方法
  async addExercisePlan(plan: Omit<ExercisePlan, 'id'>): Promise<ExercisePlan> {
    try {
      return await databaseService.create(this.planTableName, plan)
    } catch (error) {
      console.error('添加运动计划失败:', error)
      throw error
    }
  }

  async getAllExercisePlans(): Promise<ExercisePlan[]> {
    try {
      return await databaseService.getAll(this.planTableName)
    } catch (error) {
      console.error('获取运动计划失败:', error)
      return []
    }
  }

  async getActiveExercisePlans(): Promise<ExercisePlan[]> {
    try {
      return await databaseService.query(this.planTableName, (plan: ExercisePlan) => 
        plan.active
      )
    } catch (error) {
      console.error('获取活跃运动计划失败:', error)
      return []
    }
  }

  async updateExercisePlan(id: string, updates: Partial<ExercisePlan>): Promise<ExercisePlan> {
    try {
      return await databaseService.update(this.planTableName, id, updates)
    } catch (error) {
      console.error('更新运动计划失败:', error)
      throw error
    }
  }

  async deleteExercisePlan(id: string): Promise<boolean> {
    try {
      return await databaseService.delete(this.planTableName, id)
    } catch (error) {
      console.error('删除运动计划失败:', error)
      throw error
    }
  }

  // 统计分析方法
  async getDailyExerciseSummary(date: string): Promise<ExerciseSummary> {
    try {
      const records = await this.getExerciseRecordsByDate(date)
      const completedRecords = records.filter(record => record.completed)
      
      const summary = completedRecords.reduce((acc, record) => {
        acc.totalDuration += record.duration
        acc.totalCalories += record.calories
        acc.completedSessions += 1
        return acc
      }, {
        totalDuration: 0,
        totalCalories: 0,
        completedSessions: 0,
        averageIntensity: 'medium'
      })

      // 计算平均强度
      if (completedRecords.length > 0) {
        const intensityMap = { low: 1, medium: 2, high: 3 }
        const averageIntensityValue = completedRecords.reduce((sum, record) => 
          sum + intensityMap[record.intensity], 0
        ) / completedRecords.length

        if (averageIntensityValue <= 1.5) summary.averageIntensity = 'low'
        else if (averageIntensityValue <= 2.5) summary.averageIntensity = 'medium'
        else summary.averageIntensity = 'high'
      }

      return summary
    } catch (error) {
      console.error('计算运动总结失败:', error)
      return {
        totalDuration: 0,
        totalCalories: 0,
        completedSessions: 0,
        averageIntensity: 'medium'
      }
    }
  }

  async getWeeklyExerciseSummary(): Promise<ExerciseSummary> {
    try {
      const endDate = new Date().toISOString().split('T')[0]
      const startDate = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0]

      const records = await this.getExerciseRecordsByDateRange(startDate, endDate)
      const completedRecords = records.filter(record => record.completed)

      const summary = completedRecords.reduce((acc, record) => {
        acc.totalDuration += record.duration
        acc.totalCalories += record.calories
        acc.completedSessions += 1
        return acc
      }, {
        totalDuration: 0,
        totalCalories: 0,
        completedSessions: 0,
        averageIntensity: 'medium'
      })

      // 计算平均强度
      if (completedRecords.length > 0) {
        const intensityMap = { low: 1, medium: 2, high: 3 }
        const averageIntensityValue = completedRecords.reduce((sum, record) => 
          sum + intensityMap[record.intensity], 0
        ) / completedRecords.length

        if (averageIntensityValue <= 1.5) summary.averageIntensity = 'low'
        else if (averageIntensityValue <= 2.5) summary.averageIntensity = 'medium'
        else summary.averageIntensity = 'high'
      }

      return summary
    } catch (error) {
      console.error('计算周运动总结失败:', error)
      return {
        totalDuration: 0,
        totalCalories: 0,
        completedSessions: 0,
        averageIntensity: 'medium'
      }
    }
  }

  // 获取运动趋势数据
  async getExerciseTrend(days: number = 7): Promise<{
    dates: string[]
    duration: number[]
    calories: number[]
    sessions: number[]
  }> {
    try {
      const endDate = new Date().toISOString().split('T')[0]
      const startDate = new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0]

      const records = await this.getExerciseRecordsByDateRange(startDate, endDate)
      
      // 按日期分组
      const dailyData: Record<string, ExerciseSummary> = {}
      
      for (let i = 0; i < days; i++) {
        const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
          .toISOString().split('T')[0]
        dailyData[date] = {
          totalDuration: 0,
          totalCalories: 0,
          completedSessions: 0,
          averageIntensity: 'medium'
        }
      }

      // 聚合数据
      records.forEach(record => {
        const data = dailyData[record.date]
        if (data && record.completed) {
          data.totalDuration += record.duration
          data.totalCalories += record.calories
          data.completedSessions += 1
        }
      })

      const dates = Object.keys(dailyData).sort()
      return {
        dates,
        duration: dates.map(date => dailyData[date].totalDuration),
        calories: dates.map(date => dailyData[date].totalCalories),
        sessions: dates.map(date => dailyData[date].completedSessions)
      }
    } catch (error) {
      console.error('获取运动趋势失败:', error)
      return {
        dates: [],
        duration: [],
        calories: [],
        sessions: []
      }
    }
  }
}

export const exerciseService = new ExerciseService()




