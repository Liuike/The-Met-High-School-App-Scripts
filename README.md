# The MET High School Apps Script Projects

This repository contains independent Google Apps Script projects used to automate school workflows. Each directory is a separate Apps Script project, with deployable source in `src/` and its own setup notes.

## Projects

- [Benchmark Date Updater](BenchmarkDateUpdater/README.md) — maintains benchmark dates in a spreadsheet.
- [Internship Status Tracker](InternshipStatusTracker/README.md) — aggregates internship/compliance status by advisor.
- [Mentor–Mentee Matchmaking](MentorMenteeMatchmaking/README.md) — matches mentors and mentees from spreadsheet data.
- [Pathway Interview Scheduler](PathwayInterviewScheduler/README.md) — schedules pathway interviews on Google Calendar.
- [Vet Tech Data Organizer](VetTechDataOrganizer/README.md) — manages veterinary-tech standards and progress data.
- [WorkTracker Duplication](WorkTrackerDuplication/README.md) — creates protected student work-tracker sheets from a template.

## Before publishing

Student data, exports, deployment IDs, and local school configuration are intentionally ignored. Do not force-add ignored files. For projects with a `*.example.js` configuration file, copy it to the corresponding ignored filename and fill in local values before deploying.

Each project can be deployed independently with [clasp](https://github.com/google/clasp); create its local `.clasp.json` from the Apps Script project you intend to deploy.
