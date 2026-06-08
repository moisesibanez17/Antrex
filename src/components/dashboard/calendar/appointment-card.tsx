type BookingStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'

const STATUS_STYLES: Record<BookingStatus, string> = {
  PENDING:   'bg-amber-50 border-amber-200 text-amber-900',
  CONFIRMED: 'bg-blue-50 border-blue-200 text-blue-900',
  COMPLETED: 'bg-green-50 border-green-200 text-green-900',
  CANCELLED: 'bg-red-50 border-red-200 text-red-900 opacity-60',
}

interface AppointmentCardProps {
  customerName: string
  serviceName: string
  startTime: Date
  status: BookingStatus
}

export function AppointmentCard({ customerName, serviceName, startTime, status }: AppointmentCardProps) {
  return (
    <div className={`rounded border p-1.5 text-xs cursor-pointer hover:opacity-80 transition-opacity ${STATUS_STYLES[status]}`}>
      <p className="font-semibold truncate">{customerName}</p>
      <p className="truncate opacity-75">{serviceName}</p>
      <p className="mt-0.5 opacity-60">
        {startTime.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
      </p>
    </div>
  )
}
