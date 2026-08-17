/**
 * DataReader.js - Functions for reading data from Google Sheets
 */

/**
 * Gets the school year for a given timestamp
 * Any timestamp after July 1st is mapped to the next school year
 * e.g., Sep 2025 -> "2025-2026", Aug 2026 -> "2026-2027"
 * @param {Date} timestamp - The timestamp from the form response
 * @returns {string} The school year in format "YYYY-YYYY"
 */
function getSchoolYear(timestamp) {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed (0 = January, 6 = July)
  
  // If month is July (6) or later, it's the next school year
  if (month >= 6) {
    return `${year}-${year + 1}`;
  } else {
    return `${year - 1}-${year}`;
  }
}

/**
 * Gets the current school year based on today's date
 * @returns {string} The current school year in format "YYYY-YYYY"
 */
function getCurrentSchoolYear() {
  return getSchoolYear(new Date());
}

/**
 * Reads mentor data from spreadsheet
 * Actual columns: Timestamp (0), Email (1), Full Name (2), Advisor (3), 
 *                 Time Type Selection (4), Weekly-recurring (5), Single-occurrence (6),
 *                 Weekly-recurring duplicate (7), Single-occurrence duplicate (8), Mentoring Type (9)
 * Each object contains: { name, advisor, timeSlots, subject, mentoringType }
 * Filters to only include entries from the specified school year (defaults to current)
 * @param {string} spreadsheetId - The ID of the spreadsheet
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function readMentorData(spreadsheetId, schoolYear) {
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    
    const targetSchoolYear = schoolYear || getCurrentSchoolYear();
    const mentors = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      // Actual columns: Timestamp (0), Email (1), Full Name (2), Advisor (3),
      //                 Time Type Selection (4), Weekly-recurring (5), Single-occurrence (6),
      //                 Weekly-recurring duplicate (7), Single-occurrence duplicate (8), Mentoring Type (9)
      const timestamp = row[0];
      const name = row[2];
      const advisor = row[3];
      const recurring1 = row[5] || '';
      const singleOccurrence1 = row[6] || '';
      const recurring2 = row[7] || '';
      const singleOccurrence2 = row[8] || '';
      const mentoringType = row[9] || '';
      
      // Skip rows that are not from the target school year
      if (timestamp && getSchoolYear(timestamp) !== targetSchoolYear) {
        continue;
      }
      
      // Combine all time slots (use whichever columns have data)
      const timeSlotParts = [];
      if (recurring1) timeSlotParts.push(recurring1.toString().trim());
      if (singleOccurrence1) timeSlotParts.push(singleOccurrence1.toString().trim());
      if (recurring2) timeSlotParts.push(recurring2.toString().trim());
      if (singleOccurrence2) timeSlotParts.push(singleOccurrence2.toString().trim());
      
      const timeSlots = timeSlotParts.join('\n');
      
      // Skip empty rows or rows without any time slots
      if (!name || !timeSlots) continue;
      
      mentors.push({
        name: name.toString().trim(),
        advisor: advisor.toString().trim(),
        timeSlots: timeSlots,
        subject: 'General', // No subject column in form, use default
        mentoringType: mentoringType.toString().trim(),
        schoolYear: targetSchoolYear
      });
    }
    
    return mentors;
  } catch (error) {
    Logger.log(`Error reading mentor spreadsheet ${spreadsheetId}: ${error.message}`);
    return [];
  }
}

/**
 * Reads mentee data from spreadsheet (One-on-One Support form)
 * Actual columns: Timestamp (0), Email (1), Full Name (2), Advisor (3),
 *                 Time Type Selection (4), Weekly-recurring (5), Single-occurrence (6),
 *                 Weekly-recurring duplicate (7), Single-occurrence duplicate (8)
 * Each object contains: { name, advisor, timeSlots, participantType }
 * Note: All respondents to this form are automatically seeking "One-on-One" support
 * Filters to only include entries from the specified school year (defaults to current)
 * @param {string} spreadsheetId - The ID of the spreadsheet
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function readMenteeData(spreadsheetId, schoolYear) {
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    
    const targetSchoolYear = schoolYear || getCurrentSchoolYear();
    const mentees = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      // Actual columns: Timestamp (0), Email (1), Full Name (2), Advisor (3),
      //                 Time Type Selection (4), Weekly-recurring (5), Single-occurrence (6),
      //                 Weekly-recurring duplicate (7), Single-occurrence duplicate (8)
      const timestamp = row[0];
      const name = row[2];
      const advisor = row[3];
      const recurring1 = row[5] || '';
      const singleOccurrence1 = row[6] || '';
      const recurring2 = row[7] || '';
      const singleOccurrence2 = row[8] || '';
      
      // Skip rows that are not from the target school year
      if (timestamp && getSchoolYear(timestamp) !== targetSchoolYear) {
        continue;
      }
      
      // Combine all time slots (use whichever columns have data)
      const timeSlotParts = [];
      if (recurring1) timeSlotParts.push(recurring1.toString().trim());
      if (singleOccurrence1) timeSlotParts.push(singleOccurrence1.toString().trim());
      if (recurring2) timeSlotParts.push(recurring2.toString().trim());
      if (singleOccurrence2) timeSlotParts.push(singleOccurrence2.toString().trim());
      
      const timeSlots = timeSlotParts.join('\n');
      
      // Skip empty rows or rows without any time slots
      if (!name || !timeSlots) continue;
      
      mentees.push({
        name: name.toString().trim(),
        advisor: advisor.toString().trim(),
        timeSlots: timeSlots,
        participantType: 'One-on-One', // Automatically set - this form is for One-on-One support
        schoolYear: targetSchoolYear
      });
    }
    
    return mentees;
  } catch (error) {
    Logger.log(`Error reading mentee spreadsheet ${spreadsheetId}: ${error.message}`);
    return [];
  }
}

/**
 * Reads advisor data from spreadsheet (Classroom Academic Support form)
 * Actual columns: Timestamp (0), Email (1), Advisory (2),
 *                 Time Type Selection (3), Weekly-recurring (4), Single-occurrence (5),
 *                 Weekly-recurring duplicate (6), Single-occurrence duplicate (7)
 * Each object contains: { name, advisor, timeSlots, participantType }
 * Note: All respondents to this form are automatically seeking "Classroom Academic Support"
 * Filters to only include entries from the specified school year (defaults to current)
 * @param {string} spreadsheetId - The ID of the spreadsheet
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function readAdvisorData(spreadsheetId, schoolYear) {
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    
    const targetSchoolYear = schoolYear || getCurrentSchoolYear();
    const advisors = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      // Actual columns: Timestamp (0), Email (1), Advisory (2),
      //                 Time Type Selection (3), Weekly-recurring (4), Single-occurrence (5),
      //                 Weekly-recurring duplicate (6), Single-occurrence duplicate (7)
      const timestamp = row[0];
      const advisory = row[2];
      const recurring1 = row[4] || '';
      const singleOccurrence1 = row[5] || '';
      const recurring2 = row[6] || '';
      const singleOccurrence2 = row[7] || '';
      
      // Skip rows that are not from the target school year
      if (timestamp && getSchoolYear(timestamp) !== targetSchoolYear) {
        continue;
      }
      
      // Combine all time slots (use whichever columns have data)
      const timeSlotParts = [];
      if (recurring1) timeSlotParts.push(recurring1.toString().trim());
      if (singleOccurrence1) timeSlotParts.push(singleOccurrence1.toString().trim());
      if (recurring2) timeSlotParts.push(recurring2.toString().trim());
      if (singleOccurrence2) timeSlotParts.push(singleOccurrence2.toString().trim());
      
      const timeSlots = timeSlotParts.join('\n');
      
      // Skip empty rows or rows without any time slots
      if (!advisory || !timeSlots) continue;
      
      // Use advisory name as both name and advisor for consistency
      advisors.push({
        name: advisory.toString().trim(),
        advisor: advisory.toString().trim(),
        timeSlots: timeSlots,
        participantType: 'Classroom Academic Support', // Automatically set - this form is for Classroom Academic Support
        schoolYear: targetSchoolYear
      });
    }
    
    return advisors;
  } catch (error) {
    Logger.log(`Error reading advisor spreadsheet ${spreadsheetId}: ${error.message}`);
    return [];
  }
}

/**
 * Reads participant data (mentee or advisor) from spreadsheet
 * @deprecated Use readMenteeData() or readAdvisorData() instead
 * This function is kept for backwards compatibility
 */
function readParticipantData(spreadsheetId) {
  // Default to mentee format for backwards compatibility
  return readMenteeData(spreadsheetId);
}

/**
 * Reads out-of-school mentor data from spreadsheet
 * Actual columns: Timestamp (0), Email (1), Full Name (2),
 *                 Time Type Selection (3), Weekly-recurring (4), Single-occurrence (5),
 *                 Weekly-recurring duplicate (6), Single-occurrence duplicate (7), 
 *                 Mentoring Subjects (8) - comma-separated list
 * Each object contains: { name, timeSlots, mentoringSubjects (array), schoolYear }
 * @param {string} spreadsheetId - The ID of the spreadsheet
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function readOutOfSchoolMentorData(spreadsheetId, schoolYear) {
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    
    const targetSchoolYear = schoolYear || getCurrentSchoolYear();
    const mentors = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const timestamp = row[0];
      const name = row[2];
      const recurring1 = row[4] || '';
      const singleOccurrence1 = row[5] || '';
      const recurring2 = row[6] || '';
      const singleOccurrence2 = row[7] || '';
      const mentoringSubjectsRaw = row[8] || '';
      
      // Skip rows that are not from the target school year
      if (timestamp && getSchoolYear(timestamp) !== targetSchoolYear) {
        continue;
      }
      
      // Combine all time slots
      const timeSlotParts = [];
      if (recurring1) timeSlotParts.push(recurring1.toString().trim());
      if (singleOccurrence1) timeSlotParts.push(singleOccurrence1.toString().trim());
      if (recurring2) timeSlotParts.push(recurring2.toString().trim());
      if (singleOccurrence2) timeSlotParts.push(singleOccurrence2.toString().trim());
      
      const timeSlots = timeSlotParts.join('\n');
      
      // Parse comma-separated mentoring subjects
      const mentoringSubjects = mentoringSubjectsRaw
        .toString()
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0);
      
      // Skip empty rows or rows without time slots or subjects
      if (!name || !timeSlots || mentoringSubjects.length === 0) continue;
      
      mentors.push({
        name: name.toString().trim(),
        timeSlots: timeSlots,
        mentoringSubjects: mentoringSubjects,
        schoolYear: targetSchoolYear
      });
    }
    
    return mentors;
  } catch (error) {
    Logger.log(`Error reading out-of-school mentor spreadsheet ${spreadsheetId}: ${error.message}`);
    return [];
  }
}

/**
 * Reads out-of-school mentee data from spreadsheet
 * Actual columns: Timestamp (0), Email (1), Full Name (2), Advisor (3),
 *                 Time Type Selection (4), Weekly-recurring (5), Single-occurrence (6),
 *                 Weekly-recurring duplicate (7), Single-occurrence duplicate (8),
 *                 Seeking Subjects (9) - comma-separated list
 * Each object contains: { name, advisor, timeSlots, seekingSubjects (array), schoolYear }
 * @param {string} spreadsheetId - The ID of the spreadsheet
 * @param {string} schoolYear - Optional school year to filter (e.g., "2025-2026"). Defaults to current school year.
 */
function readOutOfSchoolMenteeData(spreadsheetId, schoolYear) {
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    
    const targetSchoolYear = schoolYear || getCurrentSchoolYear();
    const mentees = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const timestamp = row[0];
      const name = row[2];
      const advisor = row[3];
      const recurring1 = row[5] || '';
      const singleOccurrence1 = row[6] || '';
      const recurring2 = row[7] || '';
      const singleOccurrence2 = row[8] || '';
      const seekingSubjectsRaw = row[9] || '';
      
      // Skip rows that are not from the target school year
      if (timestamp && getSchoolYear(timestamp) !== targetSchoolYear) {
        continue;
      }
      
      // Combine all time slots
      const timeSlotParts = [];
      if (recurring1) timeSlotParts.push(recurring1.toString().trim());
      if (singleOccurrence1) timeSlotParts.push(singleOccurrence1.toString().trim());
      if (recurring2) timeSlotParts.push(recurring2.toString().trim());
      if (singleOccurrence2) timeSlotParts.push(singleOccurrence2.toString().trim());
      
      const timeSlots = timeSlotParts.join('\n');
      
      // Parse comma-separated seeking subjects
      const seekingSubjects = seekingSubjectsRaw
        .toString()
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0);
      
      // Skip empty rows or rows without time slots or subjects
      if (!name || !timeSlots || seekingSubjects.length === 0) continue;
      
      mentees.push({
        name: name.toString().trim(),
        advisor: advisor.toString().trim(),
        timeSlots: timeSlots,
        seekingSubjects: seekingSubjects,
        schoolYear: targetSchoolYear
      });
    }
    
    return mentees;
  } catch (error) {
    Logger.log(`Error reading out-of-school mentee spreadsheet ${spreadsheetId}: ${error.message}`);
    return [];
  }
}
