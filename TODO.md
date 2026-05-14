# Chatbot Fallback Fix Plan

## Problem
- Gemini API returns 503 (Service Unavailable) due to high demand.
- Client fallback (`buildFallbackChatAnswer`) gives generic, unhelpful responses like "I can help with attendance..." instead of answering the actual question.
- User asked "give dbms mcq" and got no actual MCQs.

## Solution
Enhance the client-side fallback functions in `client/src/App.jsx` to generate real, structured academic content for common MCA/B.Tech subjects without relying on Gemini.

## Files to Edit
- `client/src/App.jsx` — Replace `buildFallbackChatAnswer`, `buildStudyFallbackAnswer`, and `detectSubjectFromQuestion` with smarter, content-rich fallback logic.

## Steps
1. [x] Understand current fallback logic
2. [ ] Add a local knowledge bank with real MCQs and syllabus outlines for DBMS, OS, Computer Networks, Data Structures, Java
3. [ ] Update `buildStudyFallbackAnswer` to serve actual MCQs when requested
4. [ ] Update `buildStudyFallbackAnswer` to serve actual syllabus outlines when requested
5. [ ] Update `buildStudyFallbackAnswer` to serve exam/viva questions when requested
6. [ ] Test by reloading the client

