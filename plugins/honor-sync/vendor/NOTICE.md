The files in this directory are adapted from
lizupingsama/Honor-of-Kings-Match-Dashboard, commit 4ee1dc0,
https://github.com/lizupingsama/Honor-of-Kings-Match-Dashboard.

The upstream repository distributes these files under Mulan Permissive Software
License, Version 2. The license text is included as LICENSE in this directory.

Copied modules: src/lib/camp/{auth-store,camp-api,camp-client,hero-list,
wechat-login,xxtea}.ts and src/lib/rank.ts.

The local wzry-api.ts is a reduced extract of upstream src/lib/wzry-api.ts:
it retains shared types, WzryApiError, and detectMode only. auth-store.ts has
been changed to request owner-only file permissions for the login-state file.
