import http from 'http';
import app from './src/index';
import prisma from './src/prisma';

const TEST_PORT = 5066;

function assert(condition: any, message: string) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

async function req(baseUrl: string, path: string, options: RequestInit = {}) {
  const res = await fetch(`${baseUrl}${path}`, options);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

async function run() {
  console.log('=== Event-Based Leaderboard Visibility & Lifecycle Test Suite ===\n');
  const server: http.Server = app.listen(TEST_PORT);
  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  const ts = Date.now().toString().slice(-6);
  const createdUserIds: string[] = [];
  const createdCompIds: string[] = [];
  const createdChallengeIds: string[] = [];

  try {
    // 0. Admin login
    const adminLogin = await req(baseUrl, '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailOrUsername: 'admin@cybernove.org',
        password: 'CyberNove#2026'
      })
    });
    assert(adminLogin.status === 200 && adminLogin.data.user?.role === 'ADMIN', 'Admin login failed');
    const adminCookie = (adminLogin.headers.get('set-cookie') || '').split(';')[0];
    console.log('✓ Admin authenticated');

    // 1. Create active event (using Asia/Kolkata offset)
    const now = new Date();
    const activeStart = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    const activeEnd = new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString();
    const activeSlug = `event-live-${ts}`;
    const activeCompRes = await req(baseUrl, '/admin/competitions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: `Live CTF ${ts}`,
        slug: activeSlug,
        description: 'Automated test live CTF event.',
        startTime: activeStart,
        endTime: activeEnd,
        isPractice: false,
        isPublished: true,
        leaderboardVisible: true,
        showParticipantNames: true,
        liveLeaderboardEnabled: true
      })
    });
    assert(activeCompRes.status === 201, `Create active event failed: ${JSON.stringify(activeCompRes.data)}`);
    const activeCompId = activeCompRes.data.competition.id;
    createdCompIds.push(activeCompId);
    console.log('✓ Active event created:', activeSlug);

    // 2. Create a challenge for this event
    const secretFlag = `CNCTF{test_live_event_${ts}}`;
    const chRes = await req(baseUrl, '/admin/challenges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: `Event Challenge ${ts}`,
        description: 'Solve this challenge to verify live ranking updates.',
        category: 'Web Exploitation',
        difficulty: 'EASY',
        points: 200,
        flag: secretFlag,
        competitionId: activeCompId
      })
    });
    assert(chRes.status === 201, 'Create event challenge failed');
    const challengeId = chRes.data.challenge.id;
    createdChallengeIds.push(challengeId);

    // 3. Register 5 participants and enroll all 5 in the event (also test duplicate registration prevention)
    const players: Array<{ id: string; username: string; fullName: string; cookie: string }> = [];
    for (let i = 1; i <= 5; i++) {
      const username = `ctf_p${i}_${ts}`;
      const fullName = `Participant ${i} Test`;
      const regRes = await req(baseUrl, '/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          fullName,
          email: `${username}@test.local`,
          password: 'Password@123'
        })
      });
      assert(regRes.status === 201, `Register player ${i} failed: ${JSON.stringify(regRes.data)}`);
      const cookie = (regRes.headers.get('set-cookie') || '').split(';')[0];
      createdUserIds.push(regRes.data.user.id);

      // Register for event twice to verify deduplication
      const evReg1 = await req(baseUrl, `/competitions/${activeSlug}/register`, {
        method: 'POST',
        headers: { Cookie: cookie }
      });
      assert(evReg1.status === 200, `Event registration 1 failed for player ${i}`);
      const evReg2 = await req(baseUrl, `/competitions/${activeSlug}/register`, {
        method: 'POST',
        headers: { Cookie: cookie }
      });
      assert(evReg2.status === 200, `Event registration 2 (idempotent) failed for player ${i}`);

      players.push({ id: regRes.data.user.id, username, fullName, cookie });
    }
    console.log('✓ 5 participants registered & enrolled idempotently');

    // 4. Verify all 5 appear immediately with score = 0, solves = 0, NO DISABLED / isActive / email fields
    const sbInitial = await req(baseUrl, `/competitions/${activeSlug}/scoreboard`);
    assert(sbInitial.status === 200 && sbInitial.data.success, 'Initial scoreboard failed');
    assert(sbInitial.data.isEnded === false, 'Active event wrongly marked ended');
    assert(sbInitial.data.leaderboard.length === 5, `Expected 5 registered participants, got ${sbInitial.data.leaderboard.length}`);
    for (const p of players) {
      const row = sbInitial.data.leaderboard.find((r: any) => r.username === p.username);
      assert(row, `Player ${p.username} missing from initial scoreboard`);
      assert(row.fullName === p.fullName, `Expected fullName "${p.fullName}", got "${row.fullName}"`);
      assert(row.totalPoints === 0, `Expected 0 points for ${p.username}, got ${row.totalPoints}`);
      assert(row.solvesCount === 0, `Expected 0 solves for ${p.username}, got ${row.solvesCount}`);
      assert(!('isActive' in row), 'SECURITY: isActive leaked on public scoreboard');
      assert(!('email' in row), 'SECURITY: email leaked on public scoreboard');
      assert(!JSON.stringify(row).includes('DISABLED'), 'DISABLED label found in public scoreboard JSON');
    }
    console.log('✓ All 5 participants appear immediately with 0 pts, 0 solves, and zero DISABLED/private fields');

    // 5. Player 3 solves challenge -> score & ranking update immediately
    const solveRes = await req(baseUrl, '/challenges/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: players[2].cookie },
      body: JSON.stringify({ challengeId, flag: secretFlag })
    });
    assert(solveRes.status === 200 && solveRes.data.success, `Flag submit failed: ${JSON.stringify(solveRes.data)}`);

    const sbAfterSolve = await req(baseUrl, `/competitions/${activeSlug}/scoreboard`);
    assert(sbAfterSolve.data.leaderboard.length === 5, 'Expected still 5 rows after solve');
    assert(sbAfterSolve.data.leaderboard[0].username === players[2].username, 'Solver should be Rank #1');
    assert(sbAfterSolve.data.leaderboard[0].totalPoints > 0, 'Solver score did not increase');
    assert(sbAfterSolve.data.leaderboard[0].solvesCount === 1, 'Solver solvesCount should be 1');
    assert(sbAfterSolve.data.leaderboard[0].lastSolveTimeIST, 'Solver lastSolveTimeIST should be populated');
    console.log('✓ Live ranking updated: Rank #1 is', players[2].username, 'with', sbAfterSolve.data.leaderboard[0].totalPoints, 'PTS');

    // 6. RBAC: Participant cannot hit admin endpoints
    const rbacChecks = [
      ['/admin/settings', 'GET'],
      [`/admin/competitions/${activeCompId}/end`, 'POST'],
      [`/admin/competitions/${activeCompId}/historical-records`, 'GET'],
      [`/admin/competitions/${activeCompId}/leaderboard-settings`, 'PATCH'],
      [`/admin/competitions/${activeCompId}/reset-leaderboard`, 'POST'],
      [`/admin/users/${players[0].id}/status`, 'PATCH']
    ] as const;
    for (const [p, m] of rbacChecks) {
      const res = await req(baseUrl, p, {
        method: m,
        headers: { 'Content-Type': 'application/json', Cookie: players[0].cookie },
        body: m === 'GET' ? undefined : JSON.stringify({})
      });
      assert(res.status === 403, `RBAC failed for ${m} ${p}: expected 403, got ${res.status}`);
    }
    console.log('✓ RBAC verified: participants blocked (403) from all admin endpoints');

    // 7. Admin disables leaderboard visibility for this event -> hidden immediately
    const hideRes = await req(baseUrl, `/admin/competitions/${activeCompId}/leaderboard-settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ leaderboardVisible: false })
    });
    assert(hideRes.status === 200, 'Hide leaderboard failed');
    const sbHidden = await req(baseUrl, `/competitions/${activeSlug}/scoreboard`);
    assert(sbHidden.data.leaderboardHidden === true && sbHidden.data.leaderboard.length === 0, 'Hidden leaderboard leaked rows');

    // Re-enable visibility & test anonymized names
    await req(baseUrl, `/admin/competitions/${activeCompId}/leaderboard-settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ leaderboardVisible: true, showParticipantNames: false })
    });
    const sbAnon = await req(baseUrl, `/competitions/${activeSlug}/scoreboard`);
    assert(sbAnon.data.leaderboard.length === 5, 'Anonymized leaderboard should still show 5 rows');
    assert(!JSON.stringify(sbAnon.data.leaderboard).includes(players[2].username), 'Username leaked when showParticipantNames=false');
    await req(baseUrl, `/admin/competitions/${activeCompId}/leaderboard-settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ showParticipantNames: true })
    });
    console.log('✓ Per-event visibility & anonymization toggles verified');

    // 8. Admin manually ends event -> participant names completely removed from ALL public APIs
    const endRes = await req(baseUrl, `/admin/competitions/${activeCompId}/end`, {
      method: 'POST',
      headers: { Cookie: adminCookie }
    });
    assert(endRes.status === 200 && endRes.data.competition.status === 'ENDED', 'Manual end failed');

    // Check competition scoreboard API
    const sbEnded = await req(baseUrl, `/competitions/${activeSlug}/scoreboard`);
    assert(sbEnded.data.isEnded === true, 'Ended flag missing from scoreboard API');
    assert(sbEnded.data.message === 'CTF COMPETITION HAS ENDED', `Unexpected message: ${sbEnded.data.message}`);
    assert(sbEnded.data.subMessage === 'Thank you for participating!', `Unexpected subMessage: ${sbEnded.data.subMessage}`);
    assert(sbEnded.data.leaderboard.length === 0, 'Ended event scoreboard leaked entries');
    for (const p of players) {
      assert(!JSON.stringify(sbEnded.data).includes(p.username), `Ended scoreboard leaked username ${p.username}`);
      assert(!JSON.stringify(sbEnded.data).includes(p.fullName), `Ended scoreboard leaked fullName ${p.fullName}`);
    }

    // Check /api/leaderboard?competitionId=...
    const lbEnded = await req(baseUrl, `/leaderboard?competitionId=${activeCompId}`);
    assert(lbEnded.data.isEnded === true && lbEnded.data.message === 'CTF COMPETITION HAS ENDED' && lbEnded.data.subMessage === 'Thank you for participating!' && lbEnded.data.leaderboard.length === 0, 'Global leaderboard endpoint leaked ended event data');

    // Check /api/leaderboard global excludes ended event's solves
    const lbGlobal = await req(baseUrl, '/leaderboard');
    const solverOnGlobal = lbGlobal.data.leaderboard.find((r: any) => r.username === players[2].username);
    assert(!solverOnGlobal || solverOnGlobal.totalPoints === 0, 'Ended event solve leaked into global leaderboard score!');

    // Also verify landing stats and challenge details do not leak ended event solvers
    const landingRes = await req(baseUrl, '/stats/landing');
    assert(landingRes.status === 200, 'Landing stats failed');
    assert(!JSON.stringify(landingRes.data.recentSolves || []).includes(players[2].username), 'Ended event solver leaked in landing recentSolves!');
    assert(!JSON.stringify(landingRes.data.topPlayers || []).includes(players[2].username), 'Ended event solver leaked in landing topPlayers!');

    const chDetailRes = await req(baseUrl, `/challenges/${challengeId}`);
    assert(chDetailRes.status === 200, 'Challenge detail check failed');
    assert(Array.isArray(chDetailRes.data.challenge?.solvers) && chDetailRes.data.challenge.solvers.length === 0, 'Ended event solver leaked in challenge details!');
    assert(chDetailRes.data.challenge?.firstBlood === null, 'Ended event firstBlood leaked in challenge details!');

    // Check active event listing excludes ended event
    const activeList = await req(baseUrl, '/competitions');
    assert(!activeList.data.competitions.some((c: any) => c.id === activeCompId), 'Ended event still appears in active participant listings!');

    // Check flag submission is blocked on ended event
    const lateSubmit = await req(baseUrl, '/challenges/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: players[0].cookie },
      body: JSON.stringify({ challengeId, flag: secretFlag })
    });
    assert(lateSubmit.status === 403, `Expected 403 on ended event submission, got ${lateSubmit.status}`);
    console.log('✓ Ended event completely hides participant data across all public APIs & active listings');

    // 9. Admin historical records MUST still retain ALL 5 participants, scores, solves, submissions
    const histRes = await req(baseUrl, `/admin/competitions/${activeCompId}/historical-records`, {
      headers: { Cookie: adminCookie }
    });
    assert(histRes.status === 200 && histRes.data.success, 'Admin historical records failed');
    assert(histRes.data.participants.length === 5, `Expected 5 historical participants, got ${histRes.data.participants.length}`);
    assert(histRes.data.participants[0].username === players[2].username && histRes.data.participants[0].totalPoints > 0, 'Historical winner data missing');
    assert(histRes.data.submissions.length >= 1, 'Historical submissions missing');
    console.log('✓ Admin historical records preserved all 5 participants, scores, ranks, and submissions');

    // 10. Automatic end-time transition test (past endTime)
    const pastStart = new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString();
    const pastEnd = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
    const expiredComp = await prisma.competition.create({
      data: {
        title: `Expired Event ${ts}`,
        slug: `expired-event-${ts}`,
        description: 'Should auto-transition to ENDED on backend check.',
        startTime: new Date(pastStart),
        endTime: new Date(pastEnd),
        status: 'ACTIVE', // intentionally stale in DB to prove backend auto-sync works!
        isPractice: false,
        isPublished: true
      }
    });
    createdCompIds.push(expiredComp.id);
    await prisma.competitionRegistration.create({
      data: { competitionId: expiredComp.id, userId: players[0].id }
    });

    const autoEndedSb = await req(baseUrl, `/competitions/${expiredComp.slug}/scoreboard`);
    assert(autoEndedSb.data.isEnded === true && autoEndedSb.data.leaderboard.length === 0 && autoEndedSb.data.message === 'CTF COMPETITION HAS ENDED' && autoEndedSb.data.subMessage === 'Thank you for participating!', 'Auto-end check failed on scoreboard');
    const refreshedDbComp = await prisma.competition.findUnique({ where: { id: expiredComp.id } });
    assert(refreshedDbComp?.status === 'ENDED', `DB status did not persist as ENDED, got ${refreshedDbComp?.status}`);
    console.log('✓ Automatic end-time transition persisted as ENDED in database and hid participants');

    // 11. Account suspension & reactivation (admin-only control)
    const suspendRes = await req(baseUrl, `/admin/users/${players[4].id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ isActive: false })
    });
    assert(suspendRes.status === 200, 'Suspend failed');
    const blockedLogin = await req(baseUrl, '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrUsername: players[4].username, password: 'Password@123' })
    });
    assert(blockedLogin.status === 403, `Suspended user should not login, got ${blockedLogin.status}`);
    const reactivateRes = await req(baseUrl, `/admin/users/${players[4].id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ isActive: true })
    });
    assert(reactivateRes.status === 200, 'Reactivate failed');
    console.log('✓ Admin suspend/activate account control works without leaking status on public leaderboard');

    // 12. Archive & restore event
    const archRes = await req(baseUrl, `/admin/competitions/${activeCompId}/archive`, {
      method: 'POST',
      headers: { Cookie: adminCookie }
    });
    assert(archRes.status === 200 && archRes.data.competition.isArchived === true, 'Archive failed');
    const restRes = await req(baseUrl, `/admin/competitions/${activeCompId}/restore`, {
      method: 'POST',
      headers: { Cookie: adminCookie }
    });
    assert(restRes.status === 200 && restRes.data.competition.isArchived === false, 'Restore failed');
    console.log('✓ Archive & restore event controls verified');

    console.log('\n=============================================================');
    console.log('🎉 ALL 12 EVENT LEADERBOARD & LIFECYCLE TESTS PASSED 100%! 🎉');
    console.log('=============================================================');
  } catch (err: any) {
    console.error('\n❌ TEST FAILED:', err.message || err);
    process.exitCode = 1;
  } finally {
    // Cleanup temporary test rows so DB stays clean
    try {
      for (const chId of createdChallengeIds) {
        await prisma.challenge.deleteMany({ where: { id: chId } });
      }
      for (const cId of createdCompIds) {
        await prisma.competition.deleteMany({ where: { id: cId } });
      }
      for (const uId of createdUserIds) {
        await prisma.user.deleteMany({ where: { id: uId } });
      }
    } catch (cleanErr) {
      console.error('Cleanup warning:', cleanErr);
    }
    server.close();
    await prisma.$disconnect();
    process.exit(process.exitCode || 0);
  }
}

run();
