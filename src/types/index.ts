import type { Database } from './database'

type PublicSchema = Database['public']
type TableName = keyof PublicSchema['Tables']

export type Tables<T extends TableName> = PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends TableName> = PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends TableName> = PublicSchema['Tables'][T]['Update']

export type Member = Tables<'members'>
export type MinistryFront = Tables<'ministry_fronts'>
export type MinistryRole = Tables<'ministry_roles'>
export type Schedule = Tables<'schedules'>
export type ScheduleAssignment = Tables<'schedule_assignments'>
export type ScheduleStatus = PublicSchema['Enums']['schedule_status']
