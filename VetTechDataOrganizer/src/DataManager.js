/**
 * DataManager.js
 * Handles reading and writing data from/to the relational database structure
 * Optimized to minimize Google Sheets API calls
 */

// ==================== CACHE MANAGEMENT ====================
// Cache to minimize repeated API calls
const DataCache = {
  students: null,
  skills: null,
  studentSkillData: null,
  lastRefresh: null,
  
  clear: function() {
    this.students = null;
    this.skills = null;
    this.studentSkillData = null;
    this.lastRefresh = null;
  },
  
  isValid: function() {
    if (!this.lastRefresh) return false;
    const fiveMinutes = 5 * 60 * 1000;
    return (new Date() - this.lastRefresh) < fiveMinutes;
  }
};

// ==================== DATA LOADING ====================

/**
 * Load all data from sheets in one batch (minimizes API calls)
 * @param {boolean} forceRefresh - Force reload from sheets
 * @return {Object} Object containing students, skills, and studentSkillData arrays
 */
function loadAllData(forceRefresh = false) {
  if (!forceRefresh && DataCache.isValid()) {
    return {
      students: DataCache.students,
      skills: DataCache.skills,
      studentSkillData: DataCache.studentSkillData
    };
  }
  
  const ss = getSpreadsheet();
  
  // Load all three sheets in parallel
  const studentSheet = ss.getSheetByName(CONFIG.SHEETS.STUDENT_DATA);
  const skillsSheet = ss.getSheetByName(CONFIG.SHEETS.SKILLS);
  const studentSkillSheet = ss.getSheetByName(CONFIG.SHEETS.STUDENT_SKILL_DATA);
  
  // Get all data at once (single API call per sheet)
  const studentData = studentSheet.getDataRange().getValues();
  const skillsData = skillsSheet.getDataRange().getValues();
  const studentSkillData = studentSkillSheet.getDataRange().getValues();
  
  // Parse students (skip header row)
  const students = [];
  for (let i = 1; i < studentData.length; i++) {
    const row = studentData[i];
    if (row[CONFIG.STUDENT_COLUMNS.ID]) {
      students.push({
        id: row[CONFIG.STUDENT_COLUMNS.ID],
        firstName: row[CONFIG.STUDENT_COLUMNS.FIRST_NAME] || '',
        lastName: row[CONFIG.STUDENT_COLUMNS.LAST_NAME] || '',
        gradeYear: row[CONFIG.STUDENT_COLUMNS.GRADE_YEAR] || '',
        fullName: `${row[CONFIG.STUDENT_COLUMNS.FIRST_NAME]} ${row[CONFIG.STUDENT_COLUMNS.LAST_NAME]}`.trim()
      });
    }
  }
  
  // Parse skills (skip header row)
  const skills = [];
  for (let i = 1; i < skillsData.length; i++) {
    const row = skillsData[i];
    if (row[CONFIG.SKILL_COLUMNS.ID]) {
      skills.push({
        id: row[CONFIG.SKILL_COLUMNS.ID],
        topic: row[CONFIG.SKILL_COLUMNS.TOPIC] || '',
        skill: row[CONFIG.SKILL_COLUMNS.SKILLS] || '',
        sources: row[CONFIG.SKILL_COLUMNS.SOURCES] || ''
      });
    }
  }
  
  // Parse student-skill data (skip header row)
  const studentSkills = [];
  for (let i = 1; i < studentSkillData.length; i++) {
    const row = studentSkillData[i];
    if (row[CONFIG.STUDENT_SKILL_COLUMNS.STUDENT_ID] && row[CONFIG.STUDENT_SKILL_COLUMNS.SKILL_ID]) {
      studentSkills.push({
        rowIndex: i + 1, // Store actual row number for updates
        studentId: row[CONFIG.STUDENT_SKILL_COLUMNS.STUDENT_ID],
        skillId: row[CONFIG.STUDENT_SKILL_COLUMNS.SKILL_ID],
        level: row[CONFIG.STUDENT_SKILL_COLUMNS.LEVEL] || '',
        hc: row[CONFIG.STUDENT_SKILL_COLUMNS.HC] || '',
        cc: row[CONFIG.STUDENT_SKILL_COLUMNS.CC] || '',
        ol: row[CONFIG.STUDENT_SKILL_COLUMNS.OL] || '',
        il: row[CONFIG.STUDENT_SKILL_COLUMNS.IL] || '',
        lti: row[CONFIG.STUDENT_SKILL_COLUMNS.LTI] || ''
      });
    }
  }
  
  // Update cache
  DataCache.students = students;
  DataCache.skills = skills;
  DataCache.studentSkillData = studentSkills;
  DataCache.lastRefresh = new Date();
  
  return {
    students: students,
    skills: skills,
    studentSkillData: studentSkills
  };
}

// ==================== STUDENT OPERATIONS ====================

/**
 * Get all students
 * @return {Array<Object>} Array of student objects
 */
function getAllStudents() {
  const data = loadAllData();
  return data.students;
}

/**
 * Add a new student
 * @param {string} firstName - Student's first name
 * @param {string} lastName - Student's last name
 * @param {string} gradeYear - Student's grade year
 * @return {Object} The newly created student object
 */
function addNewStudent(firstName, lastName, gradeYear) {
  const sheet = getSheet(CONFIG.SHEETS.STUDENT_DATA);
  const data = sheet.getDataRange().getValues();
  
  // Generate new ID (max existing ID + 1)
  let maxId = 0;
  for (let i = 1; i < data.length; i++) {
    const id = parseInt(data[i][CONFIG.STUDENT_COLUMNS.ID]);
    if (id > maxId) maxId = id;
  }
  const newId = maxId + 1;
  
  // Append new student
  sheet.appendRow([newId, firstName, lastName, gradeYear]);
  
  // Clear cache
  DataCache.clear();
  
  return {
    id: newId,
    firstName: firstName,
    lastName: lastName,
    gradeYear: gradeYear,
    fullName: `${firstName} ${lastName}`.trim()
  };
}

/**
 * Get student by ID
 * @param {number} studentId - The student ID
 * @return {Object|null} Student object or null if not found
 */
function getStudentById(studentId) {
  const students = getAllStudents();
  return students.find(s => s.id === studentId) || null;
}

// ==================== SKILL OPERATIONS ====================

/**
 * Get all skills
 * @return {Array<Object>} Array of skill objects
 */
function getAllSkills() {
  const data = loadAllData();
  return data.skills;
}

/**
 * Get unique topics
 * @return {Array<string>} Sorted array of unique topics
 */
function getUniqueTopics() {
  const skills = getAllSkills();
  const topics = [...new Set(skills.map(s => s.topic).filter(t => t))];
  return topics.sort();
}

/**
 * Get unique sources across all skills
 * @return {Array<string>} Sorted array of unique sources
 */
function getUniqueSources() {
  const skills = getAllSkills();
  const sourcesSet = new Set();
  
  skills.forEach(skill => {
    if (skill.sources) {
      skill.sources.split(',').forEach(source => {
        sourcesSet.add(source.trim());
      });
    }
  });
  
  return Array.from(sourcesSet).sort();
}

// ==================== STUDENT-SKILL DATA OPERATIONS ====================

/**
 * Get student-skill data for a specific student
 * @param {number} studentId - The student ID
 * @return {Array<Object>} Array of enriched student-skill records
 */
function getStudentSkillData(studentId) {
  const data = loadAllData();
  const studentSkills = data.studentSkillData.filter(ss => ss.studentId === studentId);
  
  // Enrich with skill details
  return studentSkills.map(ss => {
    const skill = data.skills.find(s => s.id === ss.skillId);
    return {
      ...ss,
      topic: skill ? skill.topic : '',
      skill: skill ? skill.skill : '',
      sources: skill ? skill.sources : ''
    };
  });
}

/**
 * Get all student-skill data with student and skill details
 * @return {Array<Object>} Array of enriched records
 */
function getAllStudentSkillData() {
  const data = loadAllData();
  
  return data.studentSkillData.map(ss => {
    const student = data.students.find(s => s.id === ss.studentId);
    const skill = data.skills.find(s => s.id === ss.skillId);
    
    return {
      ...ss,
      studentName: student ? student.fullName : '',
      topic: skill ? skill.topic : '',
      skill: skill ? skill.skill : '',
      sources: skill ? skill.sources : ''
    };
  });
}

/**
 * Initialize all skills for a new student
 * @param {number} studentId - The student ID
 * @return {number} Number of skills initialized
 */
function initializeStudentSkills(studentId) {
  const skills = getAllSkills();
  const sheet = getSheet(CONFIG.SHEETS.STUDENT_SKILL_DATA);
  
  // Check which skills already exist for this student
  const existingData = loadAllData();
  const existingSkillIds = new Set(
    existingData.studentSkillData
      .filter(ss => ss.studentId === studentId)
      .map(ss => ss.skillId)
  );
  
  // Prepare rows for new skills only
  const newRows = [];
  skills.forEach(skill => {
    if (!existingSkillIds.has(skill.id)) {
      newRows.push([
        studentId,
        skill.id,
        'Not Started', // level - default to "Not started"
        '', // hc
        '', // cc
        '', // ol
        '', // il
        ''  // lti
      ]);
    }
  });
  
  // Batch insert all rows at once
  if (newRows.length > 0) {
    const startRow = sheet.getLastRow() + 1;
    sheet.getRange(startRow, 1, newRows.length, newRows[0].length).setValues(newRows);
  }
  
  // Clear cache
  DataCache.clear();
  
  return newRows.length;
}

/**
 * Update a student-skill record
 * @param {number} rowIndex - The row number in the sheet (1-indexed)
 * @param {Object} updates - Object with fields to update
 * @return {boolean} Success status
 */
function updateStudentSkillRecord(rowIndex, updates) {
  try {
    const sheet = getSheet(CONFIG.SHEETS.STUDENT_SKILL_DATA);
    
    // Update only the specified columns
    if (updates.level !== undefined) {
      sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.LEVEL + 1).setValue(updates.level);
    }
    if (updates.hc !== undefined) {
      sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.HC + 1).setValue(updates.hc);
    }
    if (updates.cc !== undefined) {
      sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.CC + 1).setValue(updates.cc);
    }
    if (updates.ol !== undefined) {
      sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.OL + 1).setValue(updates.ol);
    }
    if (updates.il !== undefined) {
      sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.IL + 1).setValue(updates.il);
    }
    if (updates.lti !== undefined) {
      sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.LTI + 1).setValue(updates.lti);
    }
    
    // Clear cache
    DataCache.clear();
    
    return true;
  } catch (error) {
    Logger.log('Error updating student-skill record: ' + error.toString());
    return false;
  }
}

/**
 * Batch update multiple student-skill records
 * @param {Array<Object>} updates - Array of {rowIndex, updates} objects
 * @return {boolean} Success status
 */
function batchUpdateStudentSkillRecords(updates) {
  try {
    const sheet = getSheet(CONFIG.SHEETS.STUDENT_SKILL_DATA);
    
    updates.forEach(update => {
      const rowIndex = update.rowIndex;
      const data = update.updates;
      
      if (data.level !== undefined) {
        sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.LEVEL + 1).setValue(data.level);
      }
      if (data.hc !== undefined) {
        sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.HC + 1).setValue(data.hc);
      }
      if (data.cc !== undefined) {
        sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.CC + 1).setValue(data.cc);
      }
      if (data.ol !== undefined) {
        sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.OL + 1).setValue(data.ol);
      }
      if (data.il !== undefined) {
        sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.IL + 1).setValue(data.il);
      }
      if (data.lti !== undefined) {
        sheet.getRange(rowIndex, CONFIG.STUDENT_SKILL_COLUMNS.LTI + 1).setValue(data.lti);
      }
    });
    
    // Clear cache
    DataCache.clear();
    
    return true;
  } catch (error) {
    Logger.log('Error in batch update: ' + error.toString());
    return false;
  }
}
