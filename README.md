# Abdalla Ibrahim Secondary School

Updated academic rules:
- First Monthly: 0-20.
- Midterm exam component: 0-80; Midterm total = First Monthly + Midterm component (100).
- Second Monthly: 0-20.
- Final exam component: 0-80; Final total = Second Monthly + Final component (100).
- Subject final result = (Midterm total + Final total) / 2.
- PASS = 50 or above; FAIL = below 50.
- Overall average and ranking use the 11 subject final results.
- Class and whole-school rankings become available after FINAL results are published.
- At the start of a new year, PASS advances F1→F2→F3→F4; FAIL repeats; F4 PASS is graduated.
- Separate enrollments preserve each year's class and attendance history.
- Teacher assignment is per year + class + subject, so different teachers may teach the same subject in different classes.

Supabase:
1. Use this schema only in a NEW/EMPTY project before adding student data.
2. Run all of `supabase/schema.sql` once in Supabase SQL Editor.
3. Keep public sign-ups disabled.
4. Create the first administrator Auth user and insert its matching `profiles` row.
5. Never expose the service-role key in browser code or GitHub.

Promotion:
After every class's final results are complete and published, create the new academic year and run:
`select * from public.promote_students_to_new_year('PREVIOUS_YEAR_UUID','NEW_YEAR_UUID');`
Replace placeholders with real academic-year IDs. Run once per year transition.

This ZIP contains the login/dashboard foundation and updated database design. The full CRUD screens for users, students, teachers, attendance, fees, marks, publishing, rankings and year-start promotion still need implementation and testing before real data is entered.
