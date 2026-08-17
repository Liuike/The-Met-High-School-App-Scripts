/** Copy to Config.js and replace the placeholder before deployment. */
const CONFIG = {
  SPREADSHEET_ID: 'YOUR_SPREADSHEET_ID',
  SHEETS: { STUDENT_DATA: 'StudentData', SKILLS: 'Skills', STUDENT_SKILL_DATA: 'StudentSkillData' },
  STUDENT_COLUMNS: { ID: 0, FIRST_NAME: 1, LAST_NAME: 2, GRADE_YEAR: 3 },
  SKILL_COLUMNS: { ID: 0, TOPIC: 1, SKILLS: 2, SOURCES: 3 },
  STUDENT_SKILL_COLUMNS: { STUDENT_ID: 0, SKILL_ID: 1, LEVEL: 2, HC: 3, CC: 4, OL: 5, IL: 6, LTI: 7 },
  COMPLETION_METHODS: ['HC', 'CC', 'OL', 'IL', 'LTI'],
  COMPLETION_LABELS: { HC: 'High School Class', CC: 'College Class', OL: 'Online', IL: 'Independent Learning', LTI: 'Internship' }
};

function getSpreadsheet() { return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID); }
function getSheet(sheetName) { return getSpreadsheet().getSheetByName(sheetName); }
