/**
 * Main code file for Vet Tech Data Organizer
 * Manages the menu system and coordinates between UI and data operations
 */

/**
 * Serves the web app interface
 * @param {Object} e - Event object containing query parameters
 * @return {HtmlOutput} The HTML page to display
 */
function doGet(e) {
  const page = e.parameter.page || 'display';
  
  if (page === 'update') {
    return HtmlService.createHtmlOutputFromFile('UpdateForm')
      .setTitle('Update Vet Standards')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } else {
    return HtmlService.createHtmlOutputFromFile('DisplayUI')
      .setTitle('Vet Standards Dashboard')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
}

/**
 * Creates custom menu when spreadsheet opens
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Vet Standards')
    .addItem('Update Student Skills', 'showUpdateForm')
    .addItem('View Progress Dashboard', 'showDisplayUI')
    .addSeparator()
    .addItem('Refresh Data Cache', 'clearDataCache')
    .addSeparator()
    .addItem('Help', 'showHelp')
    .addToUi();
}

/**
 * Show the update form for teachers to modify student skills
 */
function showUpdateForm() {
  const html = HtmlService.createHtmlOutputFromFile('UpdateForm')
    .setWidth(1400)
    .setHeight(800)
    .setTitle('Update Vet Standards');
  SpreadsheetApp.getUi().showModalDialog(html, 'Update Student Skills');
}

/**
 * Show the display UI for viewing progress
 */
function showDisplayUI() {
  const html = HtmlService.createHtmlOutputFromFile('DisplayUI')
    .setWidth(1000)
    .setHeight(700)
    .setTitle('Progress Dashboard');
  SpreadsheetApp.getUi().showModalDialog(html, 'Student Progress Dashboard');
}

/**
 * Clear the data cache
 */
function clearDataCache() {
  DataCache.clear();
  SpreadsheetApp.getUi().alert('Success', 'Data cache has been cleared. Fresh data will be loaded on next request.', SpreadsheetApp.getUi().ButtonSet.OK);
}

/**
 * Create a new student and initialize all their skills
 * @param {string} firstName - Student's first name
 * @param {string} lastName - Student's last name
 * @param {string} gradeYear - Student's grade year
 * @return {Object} Result object with student info and count of initialized skills
 */
function createStudentAndInitialize(firstName, lastName, gradeYear) {
  try {
    // Add the student
    const student = addNewStudent(firstName, lastName, gradeYear);
    
    // Initialize all skills for this student
    const skillsCount = initializeStudentSkills(student.id);
    
    return {
      success: true,
      student: student,
      skillsInitialized: skillsCount
    };
  } catch (error) {
    Logger.log('Error in createStudentAndInitialize: ' + error.toString());
    throw error;
  }
}

/**
 * Show help information
 */
function showHelp() {
  const ui = SpreadsheetApp.getUi();
  const helpText = 
    'VET TECH DATA ORGANIZER - HELP\n\n' +
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n' +
    'GETTING STARTED:\n' +
    '1. Use "Update Student Skills" to access the interface\n' +
    '2. Add new students or select existing ones\n' +
    '3. Use filters to find specific skills quickly\n' +
    '4. Make changes directly in the table\n' +
    '5. Click "Save All Changes" to persist updates\n\n' +
    'FEATURES:\n' +
    '• Add New Students - Creates student and initializes all skills\n' +
    '• Update Existing Students - Modify completion data for skills\n' +
    '• Filter by Topic - Narrow down to specific skill categories\n' +
    '• Filter by Skill Name - Search for specific skills\n' +
    '• Filter by Source - Find skills from specific sources\n' +
    '• Batch Editing - Edit multiple skills and save all at once\n\n' +
    'DATA STRUCTURE:\n' +
    '• StudentData - Master list of students\n' +
    '• Skills - Master list of all skills\n' +
    '• StudentSkillData - Tracks each student\'s progress\n\n' +
    'COMPLETION METHODS:\n' +
    '• HC - High School Class\n' +
    '• CC - College Class\n' +
    '• OL - Online\n' +
    '• IL - Independent Learning\n' +
    '• LTI - Internship\n\n' +
    'PERFORMANCE:\n' +
    '• Data is cached for 5 minutes to reduce load times\n' +
    '• Use "Refresh Data Cache" if you need fresh data immediately\n' +
    '• Batch updates minimize API calls\n\n' +
    'For support, contact your administrator.';
  
  ui.alert('Help', helpText, ui.ButtonSet.OK);
}

/**
 * Test function to verify all components are working
 */
function testSystem() {
  Logger.log('Testing Vet Tech Data Organizer...');
  
  try {
    const data = loadAllData(true);
    Logger.log('✓ Data loaded successfully');
    Logger.log('  - Students: ' + data.students.length);
    Logger.log('  - Skills: ' + data.skills.length);
    Logger.log('  - Student-Skill Records: ' + data.studentSkillData.length);
    
    if (data.students.length > 0) {
      const testStudent = data.students[0];
      Logger.log('✓ Testing with student: ' + testStudent.fullName);
      
      const studentSkills = getStudentSkillData(testStudent.id);
      Logger.log('  - Skills for student: ' + studentSkills.length);
    }
    
    Logger.log('✓ System test complete - All components working');
  } catch (error) {
    Logger.log('✗ System test failed: ' + error.toString());
  }
}
