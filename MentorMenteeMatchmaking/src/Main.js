/**
 * Main.js - Entry point and web app interface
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
 * @param {string} mentorSpreadsheetId - The mentor spreadsheet ID
 * @param {string} menteeSpreadsheetId - The mentee spreadsheet ID
 * @param {string} advisorSpreadsheetId - The advisor spreadsheet ID
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function processMatching(mentorSpreadsheetId, menteeSpreadsheetId, advisorSpreadsheetId, schoolYear) {
  try {
    const mentors = readMentorData(mentorSpreadsheetId, schoolYear);
    const mentees = readMenteeData(menteeSpreadsheetId, schoolYear);
    const advisors = readAdvisorData(advisorSpreadsheetId, schoolYear);
    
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
 * @param {string} mentorSpreadsheetId - The mentor spreadsheet ID
 * @param {string} menteeSpreadsheetId - The mentee spreadsheet ID
 * @param {string} advisorSpreadsheetId - The advisor spreadsheet ID
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function loadParticipantLists(mentorSpreadsheetId, menteeSpreadsheetId, advisorSpreadsheetId, schoolYear) {
  try {
    const mentees = readMenteeData(menteeSpreadsheetId, schoolYear);
    const advisors = readAdvisorData(advisorSpreadsheetId, schoolYear);
    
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
 * @param {string} mentorSpreadsheetId - The mentor spreadsheet ID
 * @param {Object} selectedParticipant - The selected participant object
 * @param {string} participantType - 'mentee' or 'advisor'
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function searchMentorsForParticipant(mentorSpreadsheetId, selectedParticipant, participantType, schoolYear) {
  try {
    const mentors = readMentorData(mentorSpreadsheetId, schoolYear);
    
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
 * Process out-of-school mentoring matching
 * Matches mentors with mentees based on subject area overlap and time availability
 * @param {string} mentorSpreadsheetId - The out-of-school mentor spreadsheet ID
 * @param {string} menteeSpreadsheetId - The out-of-school mentee spreadsheet ID
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function processOutOfSchoolMatching(mentorSpreadsheetId, menteeSpreadsheetId, schoolYear) {
  try {
    const mentors = readOutOfSchoolMentorData(mentorSpreadsheetId, schoolYear);
    const mentees = readOutOfSchoolMenteeData(menteeSpreadsheetId, schoolYear);
    
    if (mentors.length === 0) {
      throw new Error('No out-of-school mentor data found. Please check the spreadsheet ID and make sure it has data.');
    }
    
    if (mentees.length === 0) {
      throw new Error('No out-of-school mentee data found. Please check the spreadsheet ID and make sure it has data.');
    }
    
    const matchResults = [];
    
    // Match mentors with mentees based on subject overlap
    for (const mentor of mentors) {
      for (const mentee of mentees) {
        // Find overlapping subjects
        const commonSubjects = mentor.mentoringSubjects.filter(subject => 
          mentee.seekingSubjects.includes(subject)
        );
        
        // Only proceed if there are common subjects
        if (commonSubjects.length > 0) {
          const result = matchTimes(mentor.timeSlots, mentee.timeSlots);
          
          if (result.matches.length > 0) {
            matchResults.push({
              mentorName: mentor.name,
              participantName: mentee.name,
              participantAdvisor: mentee.advisor,
              participantType: 'Mentee',
              mentoringType: 'Out-of-School',
              matchedSubjects: commonSubjects,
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
    throw new Error(`Failed to process out-of-school matching: ${error.message}`);
  }
}

/**
 * Load list of out-of-school mentees for selection
 * @param {string} menteeSpreadsheetId - The out-of-school mentee spreadsheet ID
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function loadOutOfSchoolMentees(menteeSpreadsheetId, schoolYear) {
  try {
    const mentees = readOutOfSchoolMenteeData(menteeSpreadsheetId, schoolYear);
    
    return {
      success: true,
      mentees: mentees
    };
    
  } catch (error) {
    throw new Error(`Failed to load out-of-school mentees: ${error.message}`);
  }
}

/**
 * Search for out-of-school mentors that match a specific mentee
 * @param {string} mentorSpreadsheetId - The out-of-school mentor spreadsheet ID
 * @param {Object} selectedMentee - The selected mentee object
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function searchOutOfSchoolMentorsForMentee(mentorSpreadsheetId, selectedMentee, schoolYear) {
  try {
    const mentors = readOutOfSchoolMentorData(mentorSpreadsheetId, schoolYear);
    
    if (mentors.length === 0) {
      throw new Error('No out-of-school mentor data found. Please check the spreadsheet ID and make sure it has data.');
    }
    
    const matchResults = [];
    
    for (const mentor of mentors) {
      // Find overlapping subjects
      const commonSubjects = mentor.mentoringSubjects.filter(subject => 
        selectedMentee.seekingSubjects.includes(subject)
      );
      
      // Only proceed if there are common subjects
      if (commonSubjects.length > 0) {
        const result = matchTimes(mentor.timeSlots, selectedMentee.timeSlots);
        
        if (result.matches.length > 0) {
          matchResults.push({
            mentorName: mentor.name,
            mentoringType: 'Out-of-School',
            matchedSubjects: commonSubjects,
            timeSlots: result.matches
          });
        }
      }
    }
    
    return {
      success: true,
      participantName: selectedMentee.name,
      participantType: 'Mentee',
      matches: matchResults
    };
    
  } catch (error) {
    throw new Error(`Failed to search out-of-school mentors: ${error.message}`);
  }
}
