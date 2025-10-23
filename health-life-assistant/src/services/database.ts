// IndexedDB 数据库服务层
import localforage from 'localforage'

class DatabaseService {
  private dbVersion = 1
  private dbName = 'HealthLifeDB'

  constructor() {
    this.initDatabase()
  }

  private async initDatabase() {
    // 配置 localforage 使用 IndexedDB
    localforage.config({
      driver: localforage.INDEXEDDB,
      name: this.dbName,
      version: this.dbVersion,
      storeName: 'health_data'
    })
  }

  // 通用CRUD操作
  async create(table: string, data: any): Promise<any> {
    try {
      const items = await this.getAll(table)
      const newItem = {
        ...data,
        id: data.id || `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }

      items.push(newItem)
      await localforage.setItem(table, items)

      return newItem
    } catch (error) {
      console.error(`Create ${table} error:`, error)
      throw error
    }
  }

  async read(table: string, id: string): Promise<any> {
    try {
      const items = await this.getAll(table)
      return items.find(item => item.id === id)
    } catch (error) {
      console.error(`Read ${table} error:`, error)
      throw error
    }
  }

  async update(table: string, id: string, data: any): Promise<any> {
    try {
      const items = await this.getAll(table)
      const index = items.findIndex(item => item.id === id)

      if (index === -1) {
        throw new Error(`Item with id ${id} not found in ${table}`)
      }

      const updatedItem = {
        ...items[index],
        ...data,
        updatedAt: new Date().toISOString()
      }

      items[index] = updatedItem
      await localforage.setItem(table, items)

      return updatedItem
    } catch (error) {
      console.error(`Update ${table} error:`, error)
      throw error
    }
  }

  async delete(table: string, id: string): Promise<boolean> {
    try {
      const items = await this.getAll(table)
      const filteredItems = items.filter(item => item.id !== id)

      if (filteredItems.length === items.length) {
        return false // Item not found
      }

      await localforage.setItem(table, filteredItems)
      return true
    } catch (error) {
      console.error(`Delete ${table} error:`, error)
      throw error
    }
  }

  async getAll(table: string): Promise<any[]> {
    try {
      const items = await localforage.getItem(table)
      return Array.isArray(items) ? items : []
    } catch (error) {
      console.error(`Get all ${table} error:`, error)
      return []
    }
  }

  async query(table: string, filter: (item: any) => boolean): Promise<any[]> {
    try {
      const items = await this.getAll(table)
      return items.filter(filter)
    } catch (error) {
      console.error(`Query ${table} error:`, error)
      return []
    }
  }

  async clearTable(table: string): Promise<void> {
    try {
      await localforage.setItem(table, [])
    } catch (error) {
      console.error(`Clear ${table} error:`, error)
      throw error
    }
  }

  // 批量操作
  async batchCreate(table: string, items: any[]): Promise<any[]> {
    try {
      const existingItems = await this.getAll(table)
      const newItems = items.map(item => ({
        ...item,
        id: item.id || `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))

      const allItems = [...existingItems, ...newItems]
      await localforage.setItem(table, allItems)

      return newItems
    } catch (error) {
      console.error(`Batch create ${table} error:`, error)
      throw error
    }
  }

  // 数据导出/导入
  async exportData(): Promise<string> {
    try {
      const tables = ['foods', 'exercises', 'health_data', 'exercise_plans', 'ai_recommendations', 'agent_interactions']
      const data: any = {}

      for (const table of tables) {
        data[table] = await this.getAll(table)
      }

      return JSON.stringify({
        version: this.dbVersion,
        exportTime: new Date().toISOString(),
        data
      })
    } catch (error) {
      console.error('Export data error:', error)
      throw error
    }
  }

  async importData(jsonData: string): Promise<void> {
    try {
      const parsed = JSON.parse(jsonData)

      if (!parsed.data) {
        throw new Error('Invalid import data format')
      }

      // 导入每个表的数据
      for (const [table, items] of Object.entries(parsed.data)) {
        await localforage.setItem(table, items)
      }
    } catch (error) {
      console.error('Import data error:', error)
      throw error
    }
  }

  // 数据库维护
  async getStorageInfo(): Promise<any> {
    try {
      const tables = ['foods', 'exercises', 'health_data', 'exercise_plans', 'ai_recommendations', 'agent_interactions']
      const info: any = {}

      for (const table of tables) {
        const items = await this.getAll(table)
        info[table] = {
          count: items.length,
          size: JSON.stringify(items).length
        }
      }

      return info
    } catch (error) {
      console.error('Get storage info error:', error)
      throw error
    }
  }

  async clearAllData(): Promise<void> {
    try {
      const tables = ['foods', 'exercises', 'health_data', 'exercise_plans', 'ai_recommendations', 'agent_interactions']
      for (const table of tables) {
        await this.clearTable(table)
      }
    } catch (error) {
      console.error('Clear all data error:', error)
      throw error
    }
  }
}

// 全局数据库服务实例
export const databaseService = new DatabaseService()




