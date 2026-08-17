/**
 * Testing.js - Test functions for development and debugging
 */

/**
 * Command-line version for testing
 */
function main(){
  // Example spreadsheet IDs - replace with actual IDs
  const MENTOR_SPREADSHEET_ID = 'YOUR_MENTOR_SPREADSHEET_ID';
  const MENTEE_SPREADSHEET_ID = 'YOUR_MENTEE_SPREADSHEET_ID';
  const ADVISOR_SPREADSHEET_ID = 'YOUR_ADVISOR_SPREADSHEET_ID';
  
  // Read data from spreadsheets
  const mentors = readMentorData(MENTOR_SPREADSHEET_ID);
  const mentees = readMenteeData(MENTEE_SPREADSHEET_ID);
  const advisors = readAdvisorData(ADVISOR_SPREADSHEET_ID);
  
  Logger.log('===== MENTOR MATCHING RESULTS =====\n');
  Logger.log(`Total Mentors: ${mentors.length}`);
  Logger.log(`Total Mentees: ${mentees.length}`);
  Logger.log(`Total Advisors: ${advisors.length}\n`);
  
  // Match One-on-One mentors with mentees
  const oneOnOneMentors = mentors.filter(m => m.mentoringType.includes('One-on-One'));
  Logger.log(`\n=== ONE-ON-ONE MATCHES (${oneOnOneMentors.length} mentors) ===`);
  for (const mentor of oneOnOneMentors) {
    for (const mentee of mentees) {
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
 * Test the processMatching function (Web UI matching logic)
 * Uses the same spreadsheet IDs as main()
 */
function testProcessMatching() {
  const MENTOR_SPREADSHEET_ID = 'YOUR_MENTOR_SPREADSHEET_ID';
  const MENTEE_SPREADSHEET_ID = 'YOUR_MENTEE_SPREADSHEET_ID';
  const ADVISOR_SPREADSHEET_ID = 'YOUR_ADVISOR_SPREADSHEET_ID';
  
  Logger.log('===== TESTING processMatching() FUNCTION =====\n');
  
  try {
    const result = processMatching(MENTOR_SPREADSHEET_ID, MENTEE_SPREADSHEET_ID, ADVISOR_SPREADSHEET_ID);
    
    if (result.success) {
      Logger.log(`✅ processMatching() executed successfully`);
      Logger.log(`Found ${result.matches.length} total matches\n`);
      
      if (result.matches.length > 0) {
        Logger.log('=== MATCHES FOUND ===');
        result.matches.forEach((match, index) => {
          Logger.log(`\nMatch ${index + 1}:`);
          Logger.log(`  Mentor: ${match.mentorName} (Advisor: ${match.mentorAdvisor})`);
          Logger.log(`  ${match.participantType}: ${match.participantName} (Advisor: ${match.participantAdvisor})`);
          Logger.log(`  Type: ${match.mentoringType}`);
          Logger.log(`  Time Slots:`);
          match.timeSlots.forEach(slot => {
            Logger.log(`    • ${slot.weekday}: ${slot.start} - ${slot.end}`);
          });
        });
      } else {
        Logger.log('⚠️ No matches found');
      }
    } else {
      Logger.log('❌ processMatching() returned success: false');
    }
    
  } catch (error) {
    Logger.log(`❌ ERROR: ${error.message}`);
    Logger.log(`Stack trace: ${error.stack}`);
  }
  
  Logger.log('\n===== END OF TEST =====');
}
