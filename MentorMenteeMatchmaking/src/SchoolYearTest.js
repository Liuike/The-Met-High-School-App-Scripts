/**
 * SchoolYearTest.js - Test functions for school year filtering logic
 * 
 * This file contains test functions to verify the school year calculation
 * and filtering behavior.
 */

/**
 * Test the school year calculation with various dates
 * Run this function from the script editor to verify the logic
 */
function testSchoolYearCalculation() {
  Logger.log('===== SCHOOL YEAR CALCULATION TESTS =====\n');
  
  // Test cases: [date string, expected school year]
  const testCases = [
    ['2025-09-15', '2025-2026'],  // September 2025 -> 2025-2026
    ['2026-08-20', '2026-2027'],  // August 2026 -> 2026-2027
    ['2025-07-01', '2025-2026'],  // July 1, 2025 -> 2025-2026 (cutoff date)
    ['2025-06-30', '2024-2025'],  // June 30, 2025 -> 2024-2025 (before cutoff)
    ['2025-01-15', '2024-2025'],  // January 2025 -> 2024-2025
    ['2025-12-10', '2025-2026'],  // December 2025 -> 2025-2026
    ['2026-03-22', '2025-2026'],  // March 2026 -> 2025-2026
  ];
  
  let allPassed = true;
  
  testCases.forEach(([dateStr, expected]) => {
    const date = new Date(dateStr);
    const result = getSchoolYear(date);
    const passed = result === expected;
    
    if (!passed) allPassed = false;
    
    Logger.log(`${passed ? '✅' : '❌'} Date: ${dateStr} => ${result} (expected: ${expected})`);
  });
  
  Logger.log('\n' + (allPassed ? '✅ All tests passed!' : '❌ Some tests failed!'));
  Logger.log('\n===== END OF TESTS =====');
}

/**
 * Display the current school year
 */
function showCurrentSchoolYear() {
  const currentYear = getCurrentSchoolYear();
  Logger.log(`Current school year: ${currentYear}`);
  
  const now = new Date();
  Logger.log(`Today's date: ${now.toDateString()}`);
}

/**
 * Test data filtering by school year
 * This simulates how the actual readMentorData function filters entries
 */
function testSchoolYearFiltering() {
  Logger.log('===== SCHOOL YEAR FILTERING TEST =====\n');
  
  const currentSchoolYear = getCurrentSchoolYear();
  Logger.log(`Current school year: ${currentSchoolYear}\n`);
  
  // Mock data with different timestamps
  const mockData = [
    { name: 'Alice', timestamp: new Date('2025-09-01') },  // Sep 2025
    { name: 'Bob', timestamp: new Date('2024-08-15') },    // Aug 2024
    { name: 'Charlie', timestamp: new Date('2025-07-10') }, // Jul 2025
    { name: 'David', timestamp: new Date('2026-01-20') },  // Jan 2026
    { name: 'Emma', timestamp: new Date('2024-12-05') },   // Dec 2024
  ];
  
  Logger.log('Entries that will be INCLUDED (current school year):');
  mockData.forEach(entry => {
    const entryYear = getSchoolYear(entry.timestamp);
    if (entryYear === currentSchoolYear) {
      Logger.log(`  ✅ ${entry.name} - ${entry.timestamp.toDateString()} (${entryYear})`);
    }
  });
  
  Logger.log('\nEntries that will be EXCLUDED (different school year):');
  mockData.forEach(entry => {
    const entryYear = getSchoolYear(entry.timestamp);
    if (entryYear !== currentSchoolYear) {
      Logger.log(`  ❌ ${entry.name} - ${entry.timestamp.toDateString()} (${entryYear})`);
    }
  });
  
  Logger.log('\n===== END OF FILTERING TEST =====');
}
