# Debt named by its builder (all 53 acting.js, 2.55 MB)
1. Copied helpers: same spring one-liner in 43 files, another version in 7; mix in all 53; two-bone reach in ~23; seven tools.js mostly the same (3 + 2 byte-identical); four of six loose.js identical. One kit/motion.js; springs with and without `lag` look alike and behave differently.
2. 1,483 lines over 400 characters, longest 1,713 (marbler); a // comment inside such a line switches off the rest.
3. ~50 own `apply`, 46 own `pose`, gliding between acts, time-jump detection, NaN guard: a fix has to be made 50 times.
4. Times as bare numbers in REEL, acts and event tables must agree by hand; each act should state its length once.
5. Props in the middle of acting (helps.js is the better split). Dead: littles() in kit/first.js, 13 `void calm` lines; me.reel set by 6 files only. Vectors made per picture in walker rackAt, barrelAt.
