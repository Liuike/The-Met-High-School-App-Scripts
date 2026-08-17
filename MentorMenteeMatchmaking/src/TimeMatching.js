/**
 * TimeMatching.js - Core time slot matching logic
 */

/**
 * Finds all matching timeslots between mentor and mentee.
 * Each entry represents recurring weekly availability on that weekday.
 * Returns an object with matches array and a message.
 */
function matchTimes(mentorStr, menteeStr) {
  const mentorSlots = mentorStr.split('\n').map(parseTimeSlot).filter(Boolean).map(restrictToSchoolHours).filter(Boolean);
  const menteeSlots = menteeStr.split('\n').map(parseTimeSlot).filter(Boolean).map(restrictToSchoolHours).filter(Boolean);
  
  // Group slots by weekday for easier matching
  const mentorByWeekday = {};
  const menteeByWeekday = {};
  
  for (const slot of mentorSlots) {
    if (!mentorByWeekday[slot.weekday]) mentorByWeekday[slot.weekday] = [];
    mentorByWeekday[slot.weekday].push(slot);
  }
  
  for (const slot of menteeSlots) {
    if (!menteeByWeekday[slot.weekday]) menteeByWeekday[slot.weekday] = [];
    menteeByWeekday[slot.weekday].push(slot);
  }
  
  const matches = [];
  
  // Find overlapping time slots on the same weekday
  for (const weekday in mentorByWeekday) {
    if (menteeByWeekday[weekday]) {
      for (const m of mentorByWeekday[weekday]) {
        for (const n of menteeByWeekday[weekday]) {
          const start = Math.max(m.startMin, n.startMin);
          const end = Math.min(m.endMin, n.endMin);
          if (end - start >= 15) {
            // Format back to time string
            matches.push({
              weekday: weekday,
              start: minutesToTime(start),
              end: minutesToTime(end)
            });
          }
        }
      }
    }
  }
  
  // Return result with appropriate message
  if (matches.length === 0) {
    return {
      matches: [],
      message: "No matching time slots found. The mentor and mentee do not have any overlapping availability within school hours (9:00 AM - 3:00 PM) with at least 15 minutes of overlap."
    };
  }
  
  return {
    matches: matches,
    message: `Found ${matches.length} matching time slot(s).`
  };
}

/**
 * Parses a time string like "Mon 10/02 09:00 AM - 10:30 AM" or "Mon 10/02 1:00 PM - 2:00 PM" into an object.
 * Handles both single-digit and two-digit hour formats.
 */
function parseTimeSlot(str) {
  // Trim whitespace and check for empty strings
  const trimmed = str ? str.trim() : '';
  if (!trimmed) return null;
  
  // Updated regex to accept both 1 or 2 digit hours
  const regex = /^(\w{3}) (\d{2}\/\d{2}) (\d{1,2}:\d{2} [AP]M) - (\d{1,2}:\d{2} [AP]M)$/;
  const match = trimmed.match(regex);
  if (!match) return null;
  
  const [_, weekday, date, start, end] = match;
  
  // Normalize times to always use two-digit format
  const normalizeTime = (timeStr) => {
    const timeParts = timeStr.match(/(\d{1,2}):(\d{2}) ([AP]M)/);
    if (!timeParts) return timeStr;
    const [__, hour, min, ampm] = timeParts;
    return `${hour.padStart(2, '0')}:${min} ${ampm}`;
  };
  
  return { 
    weekday, 
    date, 
    start: normalizeTime(start), 
    end: normalizeTime(end) 
  };
}

/**
 * Converts a time string like "09:00 AM" or "9:00 AM" to minutes since midnight.
 * Handles both single-digit and two-digit hour formats.
 */
function timeToMinutes(t) {
  const match = t.match(/(\d{1,2}):(\d{2}) ([AP]M)/);
  if (!match) {
    Logger.log(`Warning: Could not parse time "${t}"`);
    return 0;
  }
  const [_, hour, min, ampm] = match;
  let h = parseInt(hour, 10);
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h * 60 + parseInt(min, 10);
}

/**
 * Converts minutes since midnight to time string like "09:00 AM"
 */
function minutesToTime(mins) {
  let h = Math.floor(mins / 60);
  let m = mins % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  if (h > 12) h -= 12;
  return `${('0'+h).slice(-2)}:${('0'+m).slice(-2)} ${ampm}`;
}

/**
 * Restricts a time slot to be within 9:00 AM (540) and 3:00 PM (900).
 * Returns null if the slot is completely outside or invalid.
 */
function restrictToSchoolHours(slot) {
  if (!slot || !slot.start || !slot.end) return null;
  
  const start = Math.max(timeToMinutes(slot.start), 540);
  const end = Math.min(timeToMinutes(slot.end), 900);
  if (end - start < 15) return null;
  return { ...slot, startMin: start, endMin: end };
}
