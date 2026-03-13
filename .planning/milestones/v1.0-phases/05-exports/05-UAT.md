---
status: testing
phase: 05-exports
source: [05-01-SUMMARY.md, 05-02-SUMMARY.md]
started: 2026-03-12T18:00:00Z
updated: 2026-03-12T18:00:00Z
---

## Current Test
<!-- OVERWRITE each test - shows where we are -->

number: 1
name: Export PDF Button on Timesheet
expected: |
  On the Timesheet page, an "Export PDF" button is visible in the page header. It appears in both weekly and monthly views. Clicking it triggers a PDF download.
awaiting: user response

## Tests

### 1. Export PDF Button on Timesheet
expected: On the Timesheet page, an "Export PDF" button is visible in the page header. It appears in both weekly and monthly views. Clicking it triggers a PDF download.
result: [pending]

### 2. Admin Export Nav Link
expected: When logged in as an admin user, an "Export" link appears in the navigation bar (after Approvals). Clicking it navigates to the Export page.
result: [pending]

### 3. Non-Admin Export Access Denied
expected: When logged in as a non-admin user, navigating to the Export page shows an "access denied" message instead of the export form.
result: [pending]

### 4. Employee Selector on Export Page
expected: On the admin Export page, a dropdown lists employees derived from existing time entries. Selecting an employee enables the Export PDF button.
result: [pending]

### 5. Date Range Filtering on Export Page
expected: The Export page has From and To date inputs. Setting a date range and clicking Export PDF generates a PDF containing only entries within that range for the selected employee.
result: [pending]

### 6. Export Nav Link Hidden for Non-Admin
expected: When logged in as a non-admin user, the "Export" link does NOT appear in the navigation bar.
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0

## Gaps

[none yet]
