# StudyAI frontend review and patch

## Changes made
- Added /register route, SignupPage, and link from LoginPage.
- Wired sidebar logout to existing logoutUser().
- Replaced hardcoded dashboard with data from existing subject, document, and conversation API clients.
- Made dashboard overview cards navigate to subjects (the existing route that provides access to documents and chat).
- Fixed SourceCitation duplicated passage markup and nested clickable content; normalized plus signs in display title.

## Important limitations / checks
1. Signup payload is `{email, password}`. Verify the Django registration serializer accepts those fields. If it requires `username`, `password2`, or another field, adapt the payload and form accordingly. Backend source was not in this archive.
2. Dashboard counts are calculated client-side by fetching all subjects and each subject’s documents and conversations. Paginated API responses may yield partial counts; this is suitable for a small project, not authoritative totals at scale.
3. The backend must expose `sources[].content` to display passages. Frontend cannot recover missing passage text.
4. Library and Settings placeholders removed rather than implying they are working routes.
5. Mobile sidebar is still hidden at small breakpoints. A responsive navigation design is the next UI task.
6. No end-to-end backend integration test was possible from this frontend-only archive.

## Apply
Copy the changed files into your existing frontend, or use the complete ZIP. Keep your local `.env` and `node_modules`; neither is included.
Run `npm install`, `npm run build`, then `npm run dev`.
