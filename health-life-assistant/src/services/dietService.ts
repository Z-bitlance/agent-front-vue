import { databaseService } from './database'

export interface FoodRecord {
  id: string
  name: string
  weight: number
  calories: number
  protein: number
  fat: number
  carbs: number
  fiber: number
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  date: string
  time: string
  createdAt?: string
  updatedAt?: string
}

export interface NutritionSummary {
  totalCalories: number
  totalProtein: number
  totalFat: number
  totalCarbs: number
  totalFiber: number
  mealCount: number
}

class DietService {
  private readonly tableName = 'foods'

  // 添加饮食记录
  async addFoodRecord(record: Omit<FoodRecord, 'id'>): Promise<FoodRecord> {
    try {
      return await databaseService.create(this.tableName, record)
    } catch (error) {
      console.error('添加饮食记录失败:', error)
      throw error
    }
  }

  // 获取所有饮食记录
  async getAllFoodRecords(): Promise<FoodRecord[]> {
    try {
      return await databaseService.getAll(this.tableName)
    } catch (error) {
      console.error('获取饮食记录失败:', error)
      return []
    }
  }

  // 根据日期获取饮食记录
  async getFoodRecordsByDate(date: string): Promise<FoodRecord[]> {
    try {
      return await databaseService.query(this.tableName, (record: FoodRecord) => 
        record.date === date
      )
    } catch (error) {
      console.error('获取日期饮食记录失败:', error)
      return []
    }
  }

  // 根据餐次获取记录
  async getFoodRecordsByMeal(date: string, mealType: FoodRecord['mealType']): Promise<FoodRecord[]> {
    try {
      return await databaseService.query(this.tableName, (record: FoodRecord) => 
        record.date === date && record.mealType === mealType
      )
    } catch (error) {
      console.error('获取餐次记录失败:', error)
      return []
    }
  }

  // 获取日期范围内的记录
  async getFoodRecordsByDateRange(startDate: string, endDate: string): Promise<FoodRecord[]> {
    try {
      return await databaseService.query(this.tableName, (record: FoodRecord) => 
        record.date >= startDate && record.date <= endDate
      )
    } catch (error) {
      console.error('获取日期范围记录失败:', error)
      return []
    }
  }

  // 更新饮食记录
  async updateFoodRecord(id: string, updates: Partial<FoodRecord>): Promise<FoodRecord> {
    try {
      return await databaseService.update(this.tableName, id, updates)
    } catch (error) {
      console.error('更新饮食记录失败:', error)
      throw error
    }
  }

  // 删除饮食记录
  async deleteFoodRecord(id: string): Promise<boolean> {
    try {
      return await databaseService.delete(this.tableName, id)
    } catch (error) {
      console.error('删除饮食记录失败:', error)
      throw error
    }
  }

  // 计算指定日期的营养总结
  async getDailyNutritionSummary(date: string): Promise<NutritionSummary> {
    try {
      const records = await this.getFoodRecordsByDate(date)
      
      return records.reduce((summary, record) => {
        const ratio = record.weight / 100 // 营养数据通常按100g计算
        
        return {
          totalCalories: summary.totalCalories + (record.calories * ratio),
          totalProtein: summary.totalProtein + (record.protein * ratio),
          totalFat: summary.totalFat + (record.fat * ratio),
          totalCarbs: summary.totalCarbs + (record.carbs * ratio),
          totalFiber: summary.totalFiber + (record.fiber * ratio),
          mealCount: summary.mealCount + 1
        }
      }, {
        totalCalories: 0,
        totalProtein: 0,
        totalFat: 0,
        totalCarbs: 0,
        totalFiber: 0,
        mealCount: 0
      })
    } catch (error) {
      console.error('计算营养总结失败:', error)
      return {
        totalCalories: 0,
        totalProtein: 0,
        totalFat: 0,
        totalCarbs: 0,
        totalFiber: 0,
        mealCount: 0
      }
    }
  }

  // 获取营养趋势数据
  async getNutritionTrend(days: number = 7): Promise<{
    dates: string[]
    calories: number[]
    protein: number[]
    fat: number[]
    carbs: number[]
  }> {
    try {
      const endDate = new Date().toISOString().split('T')[0]
      const startDate = new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0]

      const records = await this.getFoodRecordsByDateRange(startDate, endDate)
      
      // 按日期分组
      const dailyData: Record<string, NutritionSummary> = {}
      
      for (let i = 0; i < days; i++) {
        const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
          .toISOString().split('T')[0]
        dailyData[date] = {
          totalCalories: 0,
          totalProtein: 0,
          totalFat: 0,
          totalCarbs: 0,
          totalFiber: 0,
          mealCount: 0
        }
      }

      // 聚合数据
      records.forEach(record => {
        const ratio = record.weight / 100
        const data = dailyData[record.date]
        if (data) {
          data.totalCalories += record.calories * ratio
          data.totalProtein += record.protein * ratio
          data.totalFat += record.fat * ratio
          data.totalCarbs += record.carbs * ratio
          data.mealCount += 1
        }
      })

      const dates = Object.keys(dailyData).sort()
      return {
        dates,
        calories: dates.map(date => Math.round(dailyData[date].totalCalories)),
        protein: dates.map(date => Math.round(dailyData[date].totalProtein)),
        fat: dates.map(date => Math.round(dailyData[date].totalFat)),
        carbs: dates.map(date => Math.round(dailyData[date].totalCarbs))
      }
    } catch (error) {
      console.error('获取营养趋势失败:', error)
      return {
        dates: [],
        calories: [],
        protein: [],
        fat: [],
        carbs: []
      }
    }
  }
}

export const dietService = new DietService()




