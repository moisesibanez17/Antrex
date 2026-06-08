interface TimeSlot {
  startTime: string; // "09:00"
  endTime: string;   // "09:30"
}

interface BookingRange {
  start: Date;
  end: Date;
}

/**
 * Converts a Date object to minutes from midnight in local timezone.
 */
function getMinutesFromMidnight(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * Converts a "HH:MM" string format to minutes from midnight.
 */
function parseTimeStringToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Format minutes from midnight to "HH:MM" string.
 */
function formatMinutesToTimeString(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

/**
 * Calculates available slots of `slotDurationMin` for a given day,
 * checking concurrent booking overlaps against the business capacity limit.
 * 
 * @param businessStart Opening hour e.g. "09:00"
 * @param businessEnd Closing hour e.g. "18:00"
 * @param slotDurationMin Slot size in minutes, e.g. 30
 * @param existingBookings List of existing bookings on that date
 * @param capacity Maximum concurrent bookings allowed at the same time
 */
export function calculateGlobalSlots(
  businessStart: string,
  businessEnd: string,
  slotDurationMin: number,
  existingBookings: BookingRange[],
  capacity: number = 1
): TimeSlot[] {
  const availableSlots: TimeSlot[] = [];

  const startBoundMin = parseTimeStringToMinutes(businessStart);
  const endBoundMin = parseTimeStringToMinutes(businessEnd);

  // Map existing bookings on target date to numerical ranges (minutes from midnight)
  const bookingRangesMin = existingBookings.map(booking => ({
    start: getMinutesFromMidnight(booking.start),
    end: getMinutesFromMidnight(booking.end)
  }));

  let currentStart = startBoundMin;
  
  // Advance through the business hours block by block
  while (currentStart + slotDurationMin <= endBoundMin) {
    const currentEnd = currentStart + slotDurationMin;

    // Count how many current bookings conflict with this slot
    const conflictingBookingsCount = bookingRangesMin.filter(booking => {
      // Overlap formula: slotStart < bookingEnd && slotEnd > bookingStart
      return currentStart < booking.end && currentEnd > booking.start;
    }).length;

    // The slot is available if active conflicts do not exceed our concurrency capacity
    if (conflictingBookingsCount < capacity) {
      availableSlots.push({
        startTime: formatMinutesToTimeString(currentStart),
        endTime: formatMinutesToTimeString(currentEnd)
      });
    }

    currentStart += slotDurationMin;
  }

  return availableSlots;
}
