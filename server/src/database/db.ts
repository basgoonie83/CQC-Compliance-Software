import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

type TableName = 'users' | 'clinics' | 'audit_templates' | 'audits' | 'audit_responses' |
  'actions' | 'calendar_events' | 'attachments' | 'reports' | 'audit_schedules' | 'policies'

const tableMap: Record<TableName, keyof PrismaClient> = {
  users: 'user',
  clinics: 'clinic',
  audit_templates: 'auditTemplate',
  audits: 'audit',
  audit_responses: 'auditResponse',
  actions: 'action',
  calendar_events: 'calendarEvent',
  attachments: 'attachment',
  reports: 'report',
  policies: 'policy',
  audit_schedules: 'auditSchedule'
}

export class Database {
  private static initialized = false

  static async initialize(): Promise<void> {
    if (this.initialized) return

    try {
      await prisma.$connect()
      console.log('✅ Database connection established')

      // Seed admin user
      const userCount = await prisma.user.count()
      if (userCount === 0) {
        const adminPasswordHash = await bcrypt.hash('Lovely1983!', 10)
        const now = new Date()
        await prisma.user.create({
          data: {
            email: 'admin@clinic.com',
            password_hash: adminPasswordHash,
            name: 'System Administrator',
            role: 'admin',
            created_at: now,
            updated_at: now
          }
        })
        console.log('✅ Seeded default admin user')
      }

      // Seed default clinic
      const clinicCount = await prisma.clinic.count()
      if (clinicCount === 0) {
        const now = new Date()
        await prisma.clinic.create({
          data: {
            name: 'Mobile IV Drip Clinic',
            address: '123 Healthcare Lane, London, UK',
            phone: '+44 20 7123 4567',
            cqc_registration_number: 'CQC-REG-001',
            is_active: true,
            created_at: now,
            updated_at: now
          }
        })
        console.log('✅ Seeded default clinic')
      }

      this.initialized = true
    } catch (error) {
      console.error('Failed to initialize database:', error)
      throw error
    }
  }

  static async insert(table: TableName, record: any): Promise<number> {
    const model = (prisma as any)[tableMap[table]]
    const result = await model.create({ data: record })
    return result.id
  }

  static async findById(table: TableName, id: number): Promise<any | undefined> {
    const model = (prisma as any)[tableMap[table]]
    return await model.findUnique({ where: { id } })
  }

  static async findAll(table: TableName, filters: Record<string, any> = {}): Promise<any[]> {
    const model = (prisma as any)[tableMap[table]]
    return await model.findMany({ where: filters })
  }

  static async updateById(table: TableName, id: number, updates: Record<string, any>): Promise<boolean> {
    const model = (prisma as any)[tableMap[table]]
    try {
      await model.update({ where: { id }, data: updates })
      return true
    } catch (error: any) {
      if (error.code === 'P2025') {
        return false
      }
      throw error
    }
  }

  static async deleteById(table: TableName, id: number): Promise<boolean> {
    const model = (prisma as any)[tableMap[table]]
    try {
      await model.delete({ where: { id } })
      return true
    } catch (error: any) {
      if (error.code === 'P2025') {
        return false
      }
      throw error
    }
  }

  static async count(table: TableName, filters: Record<string, any> = {}): Promise<number> {
    const model = (prisma as any)[tableMap[table]]
    return await model.count({ where: filters })
  }

  static async transaction<T>(callback: () => Promise<T>): Promise<T> {
    return await prisma.$transaction(callback)
  }
}
