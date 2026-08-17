# School Year Filtering Feature

## Overview
This document describes the school year filtering feature that automatically filters form responses based on when they were submitted.

## Implementation

### School Year Calculation Logic
The school year is calculated based on the **July 1st cutoff date**:

- **Before July 1st** → Previous school year
- **July 1st or later** → Current school year

### Examples

| Submission Date | School Year |
|----------------|-------------|
| June 30, 2025  | 2024-2025   |
| July 1, 2025   | 2025-2026   |
| September 2025 | 2025-2026   |
| December 2025  | 2025-2026   |
| January 2026   | 2025-2026   |
| June 2026      | 2025-2026   |
| August 2026    | 2026-2027   |

## Code Changes

### New Functions in DataReader.js

#### `getSchoolYear(timestamp)`
Calculates the school year for a given timestamp.

**Parameters:**
- `timestamp` (Date): The timestamp from the form response

**Returns:**
- String: The school year in format "YYYY-YYYY"

**Example:**
```javascript
const date = new Date('2025-09-15');
const schoolYear = getSchoolYear(date); // Returns "2025-2026"
```

#### `getCurrentSchoolYear()`
Gets the current school year based on today's date.

**Returns:**
- String: The current school year in format "YYYY-YYYY"

**Example:**
```javascript
const currentYear = getCurrentSchoolYear(); // Returns "2025-2026" if run in October 2025
```

### Modified Functions

#### `readMentorData(spreadsheetId)`
- Now reads the timestamp column (column 0)
- Filters entries to only include those from the current school year
- Adds `schoolYear` property to each mentor object

#### `readMenteeData(spreadsheetId)`
- Now reads the timestamp column (column 0)
- Filters entries to only include those from the current school year
- Adds `schoolYear` property to each mentee object

#### `readAdvisorData(spreadsheetId)`
- Now reads the timestamp column (column 0)
- Filters entries to only include those from the current school year
- Adds `schoolYear` property to each advisor object

## Testing

A new test file `SchoolYearTest.js` has been created with the following functions:

### `testSchoolYearCalculation()`
Tests the school year calculation with various test dates to verify the logic works correctly.

**Run this from Apps Script Editor:**
1. Open the Apps Script editor
2. Select `testSchoolYearCalculation` function
3. Click Run
4. View results in Execution log (View → Logs)

### `showCurrentSchoolYear()`
Displays the current school year based on today's date.

### `testSchoolYearFiltering()`
Simulates how the data filtering works with mock data to demonstrate which entries would be included or excluded.

## Impact on Matching

### Automatic Filtering
All matching functions now automatically work with only the current school year's data:
- `processMatching()` - Main matching function
- `searchMentorsForParticipant()` - Individual participant search
- `matchBySubject()` - Subject-based matching
- `loadParticipantLists()` - Participant dropdown lists

### Benefits
1. **Clean Data**: Old responses from previous years don't clutter results
2. **Automatic Rollover**: The system automatically transitions to the new school year after July 1st
3. **No Manual Maintenance**: No need to manually delete or archive old data
4. **Historical Data Preserved**: Old data remains in spreadsheets for record-keeping

## Behavior Notes

### Automatic Transition
- On **June 30th at 11:59 PM**: System uses 2024-2025 data
- On **July 1st at 12:00 AM**: System automatically switches to 2025-2026 data

### Edge Cases
- If a form is submitted exactly at midnight on July 1st, it will be assigned to the new school year
- Empty or invalid timestamps are handled gracefully (entries without valid timestamps are skipped)

## Maintenance

### None Required
The filtering is completely automatic and requires no manual intervention:
- No configuration files to update
- No dates to change
- No data migration needed

### Future Years
The system will work correctly for any future year without code changes.

## Troubleshooting

### No matches found after July 1st
**Cause**: This is expected if all form responses were submitted in the previous school year.

**Solution**: Participants need to submit new forms for the new school year.

### Matches from previous years still showing
**Possible causes:**
1. The timestamp column is missing or corrupted
2. The form is not recording timestamps correctly

**Solution**: Check that column 0 in each spreadsheet contains valid timestamps.

### Testing for different school years
If you need to test with a specific school year (e.g., to see last year's data):

1. Modify the functions to accept an optional school year parameter
2. Or temporarily change the `getCurrentSchoolYear()` logic for testing

## Technical Details

### Date Handling
- Uses JavaScript `Date` object
- Month is 0-indexed (0 = January, 6 = July, 11 = December)
- Handles timezone automatically based on spreadsheet timezone setting

### Performance
- Filtering happens during data reading (one pass through data)
- No additional API calls required
- Minimal performance impact
