/**
 * Code.js - Main coordination file
 * 
 * This file serves as the main entry point and coordinates between modules.
 * The actual implementation is split across multiple files:
 * - Main.js: Web app interface and API functions
 * - DataReader.js: Google Sheets data reading functions
 * - TimeMatching.js: Time slot matching algorithms
 * - Testing.js: Development and testing functions
 */

/**
 * Opens the HTML interface as a web app
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Mentor Matching System')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Process matching from the web interface
 * Matches mentors with both mentees (One-on-One) and advisors (Classroom Academic Support)
 */
function processMatching(mentorSpreadsheetId, menteeSpreadsheetId, advisorSpreadsheetId) {
  try {
    const mentors = readMentorData(mentorSpreadsheetId);
    const mentees = readMenteeData(menteeSpreadsheetId);
    const advisors = readAdvisorData(advisorSpreadsheetId);
    
    if (mentors.length === 0) {
      throw new Error('No mentor data found. Please check the mentor spreadsheet ID and make sure it has data.');
    }
    
    const matchResults = [];
    
    // Match mentors with "One-on-One" subject to mentees
    const oneOnOneMentors = mentors.filter(m => m.mentoringType === 'One-on-One' || m.mentoringType.includes('One-on-One'));
    if (mentees.length > 0 && oneOnOneMentors.length > 0) {
      for (const mentor of oneOnOneMentors) {
        for (const mentee of mentees) {
          // Note: Subject matching removed - forms don't have subject field
          // Match based on mentoring type and time availability only
          
          const result = matchTimes(mentor.timeSlots, mentee.timeSlots);
          
          if (result.matches.length > 0) {
            matchResults.push({
              mentorName: mentor.name,
              mentorAdvisor: mentor.advisor,
              participantName: mentee.name,
              participantAdvisor: mentee.advisor,
              participantType: 'Mentee',
              mentoringType: 'One-on-One',
              timeSlots: result.matches
            });
          }
        }
      }
    }
    
    // Match mentors with "Classroom Academic Support" subject to advisors
    const classroomMentors = mentors.filter(m => m.mentoringType === 'Classroom Academic Support' || m.mentoringType.includes('Classroom Academic Support'));
    if (advisors.length > 0 && classroomMentors.length > 0) {
      for (const mentor of classroomMentors) {
        for (const advisor of advisors) {
          // Note: Subject matching removed - forms don't have subject field
          // Match based on mentoring type and time availability only
          
          const result = matchTimes(mentor.timeSlots, advisor.timeSlots);
          
          if (result.matches.length > 0) {
            matchResults.push({
              mentorName: mentor.name,
              mentorAdvisor: mentor.advisor,
              participantName: advisor.name,
              participantAdvisor: advisor.advisor,
              participantType: 'Advisor',
              mentoringType: 'Classroom Academic Support',
              timeSlots: result.matches
            });
          }
        }
      }
    }
    
    return {
      success: true,
      matches: matchResults
    };
    
  } catch (error) {
    throw new Error(`Failed to process matching: ${error.message}`);
  }
}

/**
 * Load list of participants (mentees and advisors) for selection
 * Called from the search tab
 */
function loadParticipantLists(mentorSpreadsheetId, menteeSpreadsheetId, advisorSpreadsheetId) {
  try {
    const mentees = readMenteeData(menteeSpreadsheetId);
    const advisors = readAdvisorData(advisorSpreadsheetId);
    
    return {
      success: true,
      mentees: mentees,
      advisors: advisors
    };
    
  } catch (error) {
    throw new Error(`Failed to load participants: ${error.message}`);
  }
}

/**
 * Search for mentors that match a specific participant (mentee or advisor)
 * Called from the search tab
 */
function searchMentorsForParticipant(mentorSpreadsheetId, selectedParticipant, participantType) {
  try {
    const mentors = readMentorData(mentorSpreadsheetId);
    
    if (mentors.length === 0) {
      throw new Error('No mentor data found. Please check the mentor spreadsheet ID and make sure it has data.');
    }
    
    const matchResults = [];
    const requiredMentoringType = participantType === 'mentee' ? 'One-on-One' : 'Classroom Academic Support';
    
    // Filter mentors by mentoring type and match with selected participant
    const filteredMentors = mentors.filter(m => m.mentoringType.includes(requiredMentoringType));
    
    for (const mentor of filteredMentors) {
      // Note: Subject matching removed - forms don't have subject field
      // Match based on mentoring type and time availability only
      
      const result = matchTimes(mentor.timeSlots, selectedParticipant.timeSlots);
      
      if (result.matches.length > 0) {
        matchResults.push({
          mentorName: mentor.name,
          mentorAdvisor: mentor.advisor,
          mentoringType: mentor.mentoringType,
          timeSlots: result.matches
        });
      }
    }
    
    return {
      success: true,
      participantName: selectedParticipant.name,
      participantType: participantType === 'mentee' ? 'Mentee' : 'Advisor',
      matches: matchResults
    };
    
  } catch (error) {
    throw new Error(`Failed to search mentors: ${error.message}`);
  }
}

/**
 * Get all unique subjects from all three spreadsheets
 * Called from the match by subject tab
 */
function getSubjects(mentorSpreadsheetId, menteeSpreadsheetId, advisorSpreadsheetId) {
  try {
    const mentors = readMentorData(mentorSpreadsheetId);
    const mentees = readMenteeData(menteeSpreadsheetId);
    const advisors = readAdvisorData(advisorSpreadsheetId);
    
    const subjectsSet = new Set();
    
    mentors.forEach(mentor => {
      if (mentor.subject) subjectsSet.add(mentor.subject);
    });
    
    mentees.forEach(mentee => {
      if (mentee.subject) subjectsSet.add(mentee.subject);
    });
    
    advisors.forEach(advisor => {
      if (advisor.subject) subjectsSet.add(advisor.subject);
    });
    
    return {
      success: true,
      subjects: Array.from(subjectsSet).sort()
    };
    
  } catch (error) {
    throw new Error(`Failed to get subjects: ${error.message}`);
  }
}

/**
 * Match mentors with mentees and advisors by a specific subject
 * Called from the match by subject tab
 */
function matchBySubject(mentorSpreadsheetId, menteeSpreadsheetId, advisorSpreadsheetId, selectedSubject) {
  try {
    const mentors = readMentorData(mentorSpreadsheetId);
    const mentees = readMenteeData(menteeSpreadsheetId);
    const advisors = readAdvisorData(advisorSpreadsheetId);
    
    // Filter by subject
    const filteredMentors = mentors.filter(m => m.subject === selectedSubject);
    const filteredMentees = mentees.filter(m => m.subject === selectedSubject);
    const filteredAdvisors = advisors.filter(m => m.subject === selectedSubject);
    
    // Split mentors by mentoring type
    const oneOnOneMentors = filteredMentors.filter(m => m.mentoringType.includes('One-on-One'));
    const classroomMentors = filteredMentors.filter(m => m.mentoringType.includes('Classroom Academic Support'));
    
    const matchResults = [];
    
    // Match One-on-One mentors with mentees
    for (const mentor of oneOnOneMentors) {
      for (const mentee of filteredMentees) {
        const result = matchTimes(mentor.timeSlots, mentee.timeSlots);
        
        if (result.matches.length > 0) {
          matchResults.push({
            mentorName: mentor.name,
            mentorAdvisor: mentor.advisor,
            participantName: mentee.name,
            participantAdvisor: mentee.advisor,
            participantType: 'Mentee',
            mentoringType: 'One-on-One',
            subject: selectedSubject,
            timeSlots: result.matches
          });
        }
      }
    }
    
    // Match Classroom Academic Support mentors with advisors
    for (const mentor of classroomMentors) {
      for (const advisor of filteredAdvisors) {
        const result = matchTimes(mentor.timeSlots, advisor.timeSlots);
        
        if (result.matches.length > 0) {
          matchResults.push({
            mentorName: mentor.name,
            mentorAdvisor: mentor.advisor,
            participantName: advisor.name,
            participantAdvisor: advisor.advisor,
            participantType: 'Advisor',
            mentoringType: 'Classroom Academic Support',
            subject: selectedSubject,
            timeSlots: result.matches
          });
        }
      }
    }
    
    return {
      success: true,
      subject: selectedSubject,
      oneOnOneMentorCount: oneOnOneMentors.length,
      classroomMentorCount: classroomMentors.length,
      menteeCount: filteredMentees.length,
      advisorCount: filteredAdvisors.length,
      matches: matchResults
    };
    
  } catch (error) {
    throw new Error(`Failed to match by subject: ${error.message}`);
  }
}

/**
 * Command-line version for testing
 */
function main(){
  // Example spreadsheet IDs - replace with actual IDs
  const MENTOR_SPREADSHEET_ID = 'your-mentor-spreadsheet-id-here';
  const MENTEE_SPREADSHEET_ID = 'your-mentee-spreadsheet-id-here';
  const ADVISOR_SPREADSHEET_ID = 'your-advisor-spreadsheet-id-here';
  
  // Read data from spreadsheets
  const mentors = readMentorData(MENTOR_SPREADSHEET_ID);
  const mentees = readParticipantData(MENTEE_SPREADSHEET_ID);
  const advisors = readParticipantData(ADVISOR_SPREADSHEET_ID);
  
  Logger.log('===== MENTOR MATCHING RESULTS =====\n');
  Logger.log(`Total Mentors: ${mentors.length}`);
  Logger.log(`Total Mentees: ${mentees.length}`);
  Logger.log(`Total Advisors: ${advisors.length}\n`);
  
  // Match One-on-One mentors with mentees
  const oneOnOneMentors = mentors.filter(m => m.mentoringType.includes('One-on-One'));
  Logger.log(`\n=== ONE-ON-ONE MATCHES (${oneOnOneMentors.length} mentors) ===`);
  for (const mentor of oneOnOneMentors) {
    for (const mentee of mentees) {
      if (mentor.subject !== mentee.subject) continue;
      
      const result = matchTimes(mentor.timeSlots, mentee.timeSlots);
      
      if (result.matches.length > 0) {
        Logger.log(`\n📅 MATCH FOUND:`);
        Logger.log(`   Mentor: ${mentor.name} (${mentor.subject})`);
        Logger.log(`   Mentee: ${mentee.name} (${mentee.subject})`);
        result.matches.forEach(match => {
          Logger.log(`   • ${match.weekday}: ${match.start} - ${match.end}`);
        });
      }
    }
  }
  
  // Match Classroom Academic Support mentors with advisors
  const classroomMentors = mentors.filter(m => m.mentoringType.includes('Classroom Academic Support'));
  Logger.log(`\n\n=== CLASSROOM ACADEMIC SUPPORT MATCHES (${classroomMentors.length} mentors) ===`);
  for (const mentor of classroomMentors) {
    for (const advisor of advisors) {
      if (mentor.subject !== advisor.subject) continue;
      
      const result = matchTimes(mentor.timeSlots, advisor.timeSlots);
      
      if (result.matches.length > 0) {
        Logger.log(`\n📅 MATCH FOUND:`);
        Logger.log(`   Mentor: ${mentor.name} (${mentor.subject})`);
        Logger.log(`   Advisor: ${advisor.name} (${advisor.subject})`);
        result.matches.forEach(match => {
          Logger.log(`   • ${match.weekday}: ${match.start} - ${match.end}`);
        });
      }
    }
  }
  
  Logger.log('\n\n===== END OF RESULTS =====');
}

/**
 * Reads mentor data from spreadsheet
 * Mentor form columns: Timestamp, Full Name, Advisor, Single Occurrence Time (3), Recurring Time (4), 
 *                      Single Occurrence Time duplicate (5), Recurring Time duplicate (6), Academic Subject (7), Mentoring Type (8)
 * Each object contains: { name, advisor, timeSlots, subject, mentoringType }
 */
function readMentorData(spreadsheetId) {
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    
    const mentors = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      // Columns: Timestamp (0), Full Name (1), Advisor (2), 
      //          Single Occurrence (3), Recurring (4), Single Occurrence (5), Recurring (6),
      //          Academic Subject (7), Mentoring Type (8)
      const name = row[1];
      const advisor = row[2];
      const singleOccurrence1 = row[3] || '';
      const recurring1 = row[4] || '';
      const singleOccurrence2 = row[5] || '';
      const recurring2 = row[6] || '';
      const subject = row[7] || '';
      const mentoringType = row[8] || '';
      
      // Combine all time slots (use whichever columns have data)
      const timeSlotParts = [];
      if (singleOccurrence1) timeSlotParts.push(singleOccurrence1.toString().trim());
      if (recurring1) timeSlotParts.push(recurring1.toString().trim());
      if (singleOccurrence2) timeSlotParts.push(singleOccurrence2.toString().trim());
      if (recurring2) timeSlotParts.push(recurring2.toString().trim());
      
      const timeSlots = timeSlotParts.join('\n');
      
      // Skip empty rows or rows without any time slots
      if (!name || !timeSlots) continue;
      
      mentors.push({
        name: name.toString().trim(),
        advisor: advisor.toString().trim(),
        timeSlots: timeSlots,
        subject: subject.toString().trim(),
        mentoringType: mentoringType.toString().trim()
      });
    }
    
    return mentors;
  } catch (error) {
    Logger.log(`Error reading mentor spreadsheet ${spreadsheetId}: ${error.message}`);
    return [];
  }
}

/**
 * Reads participant data (mentee or advisor) from spreadsheet
 * Participant form columns: Timestamp, Full Name, Advisor, Single Occurrence Time (3), Recurring Time (4),
 *                           Single Occurrence Time duplicate (5), Recurring Time duplicate (6), Academic Subject (7)
 * Each object contains: { name, advisor, timeSlots, subject }
 */
function readParticipantData(spreadsheetId) {
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    
    const participants = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      // Columns: Timestamp (0), Full Name (1), Advisor (2),
      //          Single Occurrence (3), Recurring (4), Single Occurrence (5), Recurring (6),
      //          Academic Subject (7)
      const name = row[1];
      const advisor = row[2];
      const singleOccurrence1 = row[3] || '';
      const recurring1 = row[4] || '';
      const singleOccurrence2 = row[5] || '';
      const recurring2 = row[6] || '';
      const subject = row[7] || '';
      
      // Combine all time slots (use whichever columns have data)
      const timeSlotParts = [];
      if (singleOccurrence1) timeSlotParts.push(singleOccurrence1.toString().trim());
      if (recurring1) timeSlotParts.push(recurring1.toString().trim());
      if (singleOccurrence2) timeSlotParts.push(singleOccurrence2.toString().trim());
      if (recurring2) timeSlotParts.push(recurring2.toString().trim());
      
      const timeSlots = timeSlotParts.join('\n');
      
      // Skip empty rows or rows without any time slots
      if (!name || !timeSlots) continue;
      
      participants.push({
        name: name.toString().trim(),
        advisor: advisor.toString().trim(),
        timeSlots: timeSlots,
        subject: subject.toString().trim()
      });
    }
    
    return participants;
  } catch (error) {
    Logger.log(`Error reading participant spreadsheet ${spreadsheetId}: ${error.message}`);
    return [];
  }
}

/**
 * Test function using example data instead of spreadsheets
 */
function testWithExampleData() {
  const mentors = [
    {
      name: 'John Smith',
      advisor: 'Ms. Johnson',
      subject: 'Mathematics',
      mentoringType: 'One-on-One',
      timeSlots: `Mon 10/02 09:00 AM - 10:30 AM
Tue 10/03 01:00 PM - 02:30 PM`
    },
    {
      name: 'Sarah Lee',
      advisor: 'Mr. Brown',
      subject: 'Science',
      mentoringType: 'Classroom Academic Support',
      timeSlots: `Wed 10/04 09:00 AM - 11:00 AM
Thu 10/05 01:00 PM - 02:00 PM`
    }
  ];
  
  const mentees = [
    {
      name: 'Jane Doe',
      advisor: 'Mr. Williams',
      subject: 'Mathematics',
      timeSlots: `Mon 10/02 09:15 AM - 10:15 AM
Tue 10/03 01:30 PM - 02:15 PM`
    }
  ];
  
  const advisors = [
    {
      name: 'Dr. Martinez',
      advisor: 'Principal',
      subject: 'Science',
      timeSlots: `Wed 10/04 09:30 AM - 10:30 AM
Thu 10/05 01:15 PM - 02:00 PM`
    }
  ];
  
  Logger.log('===== MENTOR MATCHING TEST RESULTS =====\n');
  
  // Test One-on-One matching
  Logger.log('=== ONE-ON-ONE MATCHES ===');
  for (const mentor of mentors.filter(m => m.mentoringType.includes('One-on-One'))) {
    for (const mentee of mentees) {
      if (mentor.subject !== mentee.subject) continue;
      
      const result = matchTimes(mentor.timeSlots, mentee.timeSlots);
      
      if (result.matches.length > 0) {
        Logger.log(`\n✅ MATCH:`);
        Logger.log(`   Mentor: ${mentor.name} (${mentor.subject})`);
        Logger.log(`   Mentee: ${mentee.name} (${mentee.subject})`);
        result.matches.forEach(match => {
          Logger.log(`   • ${match.weekday}: ${match.start} - ${match.end}`);
        });
      }
    }
  }
  
  // Test Classroom Academic Support matching
  Logger.log('\n\n=== CLASSROOM ACADEMIC SUPPORT MATCHES ===');
  for (const mentor of mentors.filter(m => m.mentoringType.includes('Classroom Academic Support'))) {
    for (const advisor of advisors) {
      if (mentor.subject !== advisor.subject) continue;
      
      const result = matchTimes(mentor.timeSlots, advisor.timeSlots);
      
      if (result.matches.length > 0) {
        Logger.log(`\n✅ MATCH:`);
        Logger.log(`   Mentor: ${mentor.name} (${mentor.subject})`);
        Logger.log(`   Advisor: ${advisor.name} (${advisor.subject})`);
        result.matches.forEach(match => {
          Logger.log(`   • ${match.weekday}: ${match.start} - ${match.end}`);
        });
      }
    }
  }
  
  Logger.log('\n\n===== END OF TEST =====');
}

/**
 * Parses a time string like "Mon 10/02 09:00 AM - 10:30 AM" into an object.
 */
function parseTimeSlot(str) {
  const regex = /^(\w{3}) (\d{2}\/\d{2}) (\d{2}:\d{2} [AP]M) - (\d{2}:\d{2} [AP]M)$/;
  const match = str.match(regex);
  if (!match) return null;
  const [_, weekday, date, start, end] = match;
  return { weekday, date, start, end };
}

/**
 * Converts a time string like "09:00 AM" to minutes since midnight.
 */
function timeToMinutes(t) {
  const [_, hour, min, ampm] = t.match(/(\d{2}):(\d{2}) ([AP]M)/);
  let h = parseInt(hour, 10);
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h * 60 + parseInt(min, 10);
}

/**
 * Restricts a time slot to be within 9:00 AM (540) and 3:00 PM (900).
 * Returns null if the slot is completely outside.
 */
function restrictToSchoolHours(slot) {
  const start = Math.max(timeToMinutes(slot.start), 540);
  const end = Math.min(timeToMinutes(slot.end), 900);
  if (end - start < 15) return null;
  return { ...slot, startMin: start, endMin: end };
}

/**
 * Finds all matching timeslots between mentor and mentee.
 * Each entry represents recurring weekly availability on that weekday.
 * Returns an object with matches array and a message.
 */
function matchTimes(mentorStr, menteeStr) {
  const mentorSlots = mentorStr.split('\n').map(parseTimeSlot).map(restrictToSchoolHours).filter(Boolean);
  const menteeSlots = menteeStr.split('\n').map(parseTimeSlot).map(restrictToSchoolHours).filter(Boolean);
  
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

function minutesToTime(mins) {
  let h = Math.floor(mins / 60);
  let m = mins % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  if (h > 12) h -= 12;
  return `${('0'+h).slice(-2)}:${('0'+m).slice(-2)} ${ampm}`;
}