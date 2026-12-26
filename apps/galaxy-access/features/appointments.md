---
title: Appointments
type: feature
---

# Appointments

The appointment book of the salon. Open it with **APPT BOOK** on the home page.
The cases are in [specs/appointments.feature](../specs/appointments.feature).

## The book

- Each technician has a column, and each row is 15 minutes. The first column, **Any Technician**, is for customers who do not mind who serves them.
- A double click on a free slot starts a new appointment. In the Android app, one tap on a slot is enough to see the message for a past day.
- The arrows next to the date go to the day before or after.

## Rules

| Rule | Where we know it from |
| --- | --- |
| Nobody can make an appointment on a day in the past. The app says "Cannot make appointment prior to today" | person: from the test cases of the owner, 2026-12-26 |

## Good to know for a test, on the web

- The names, the times and the slots are three separate tables, and the one with the slots starts with two invisible rows. So counting rows finds the wrong slot. The step "I try to book" already does it right, so use it.
- A slot has a small label with its time, "Slot time: 10:00 AM". It appears when the mouse is over the slot.

## Good to know for a test, on Android

- A slot is no element of its own. The step "I try to book" taps where the column of the technician and the row of the time meet.
- The arrows next to the date have no name, so the step finds them by their place.
- On a day in the past, the book starts at 9 in the morning. On today, it starts near the time of now.

## Probably bugs

We saw these, and the owner knows them. Until the developers answer, no test relies on them.

| What we saw | How sure |
| --- | --- |
| A click on **APPT BOOK** in the first 2 seconds after the sign-in shows "Default appointment list technician not found", and the book does not open | Seen on GitHub, and repeated on a Mac on 2026-12-26 |
| The label of the slot at 10:00 AM said 05:00 PM. That is 7 hours off, the difference between Arizona and world time | Seen once, at 7:04 PM in the store on 2026-12-25. After midnight it was right |
