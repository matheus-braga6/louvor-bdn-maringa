import { Badge } from '@/components/ui/Badge'
import type { ScheduleStatus } from '@/types'

export function ScheduleStatusBadge({ status }: { status: ScheduleStatus }) {
  return status === 'published' ? (
    <Badge tone="success">Publicada</Badge>
  ) : (
    <Badge tone="warning">Rascunho</Badge>
  )
}
