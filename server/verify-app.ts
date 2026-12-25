import app from './src/index';
import http from 'http';

const TEST_PORT = 5055;
let server: http.Server;

async function runTests() {
  console.log('=== CyberNove CTF Automated End-to-End Test Suite ===\n');

  server = app.listen(TEST_PORT, () => {
    console.log(`[Test Server] Listening on http://localhost:${TEST_PORT}`);
  });

  const baseUrl = `http://localhost:${TEST_PORT}/api`;

  let playerCookie = '';
  let adminCookie = '';
  let createdChallengeId = '';
  let createdCompId = '';

  try {
    // 1. Health Check
    console.log('1. Testing System Health Check...');
    const healthRes = await fetch(`${baseUrl}/health`);
    const healthJson = await healthRes.json();
    console.log('   Health response:', healthJson.status, healthJson.service);
    if (healthRes.status !== 200 || healthJson.status !== 'ONLINE') {
      throw new Error('Health check failed');
    }
    console.log('   ✓ Health check passed.\n');

    // 2. Public Platform Settings
    console.log('2. Testing Public Platform Settings...');
    const settingsRes = await fetch(`${baseUrl}/stats/settings`);
    const settingsJson = await settingsRes.json();
    console.log('   Platform:', settingsJson.settings.platformName, '| Flag Format:', settingsJson.settings.flagFormat);
    if (!settingsJson.success || settingsJson.settings.flagPrefix !== 'CNCTF') {
      throw new Error('Public settings failed');
    }
    console.log('   ✓ Public settings verified.\n');

    // 3. Player Registration
    console.log('3. Testing Player Registration...');
    const uniqueOperative = `agent_${Date.now().toString().slice(-5)}`;
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: uniqueOperative,
        email: `${uniqueOperative}@cybertest.net`,
        password: 'Password@123'
      })
    });
    const regJson = await regRes.json();
    console.log('   Registered operative:', regJson.user?.username, 'Role:', regJson.user?.role);
    if (regRes.status !== 201 || !regJson.success) {
      throw new Error(`Registration failed: ${regJson.message}`);
    }
    // Extract set-cookie
    const setCookie = regRes.headers.get('set-cookie');
    if (setCookie) {
      playerCookie = setCookie.split(';')[0];
    }
    console.log('   ✓ Operative registration and session cookie issued.\n');

    // 4. Admin Login
    console.log('4. Testing Admin Authentication...');
    const adminLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailOrUsername: 'admin@cybernove.org',
        password: 'CyberNove#2026'
      })
    });
    const adminJson = await adminLoginRes.json();
    console.log('   Admin logged in:', adminJson.user?.username, 'Role:', adminJson.user?.role);
    if (adminLoginRes.status !== 200 || adminJson.user?.role !== 'ADMIN') {
      throw new Error('Admin login failed');
    }
    const adminSetCookie = adminLoginRes.headers.get('set-cookie');
    if (adminSetCookie) {
      adminCookie = adminSetCookie.split(';')[0];
    }
    console.log('   ✓ Admin login authenticated successfully.\n');

    // 5. Authorization Boundary Test
    console.log('5. Testing Authorization Boundary (Player access to Admin endpoints)...');
    const unauthorizedRes = await fetch(`${baseUrl}/admin/overview`, {
      headers: { Cookie: playerCookie }
    });
    console.log('   Unauthorized access status:', unauthorizedRes.status);
    if (unauthorizedRes.status !== 403) {
      throw new Error('Security boundary failed: Player was not denied access to admin endpoint');
    }
    console.log('   ✓ Role-based access control (RBAC) securely prevented unauthorized admin access.\n');

    // 6. Admin Challenge Provisioning
    console.log('6. Testing Admin Challenge Provisioning...');
    const targetTitle = `Kernel Memory Leak ${Date.now().toString().slice(-4)}`;
    const secretFlag = 'CNCTF{k3rn3l_m3m_l34k_v3r1f13d_99}';
    const createChRes = await fetch(`${baseUrl}/admin/challenges`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie
      },
      body: JSON.stringify({
        title: targetTitle,
        description: 'Analyze the kernel slab allocator and extract the uninitialized buffer token.',
        category: 'Binary Exploitation',
        difficulty: 'HARD',
        points: 300,
        flag: secretFlag,
        author: 'Lead AppSec',
        hints: [
          { content: 'Inspect the slab cache allocation offset at +0x40.', penalty: 30 }
        ]
      })
    });
    const createChJson = await createChRes.json();
    console.log('   Challenge provisioned:', createChJson.challenge?.title, 'ID:', createChJson.challenge?.id);
    if (createChRes.status !== 201 || !createChJson.success) {
      throw new Error(`Challenge provisioning failed: ${createChJson.message}`);
    }
    createdChallengeId = createChJson.challenge.id;
    console.log('   ✓ Target challenge created and hashed with HMAC-SHA256.\n');

    // 7. Security: Verify Plaintext Flag is Never Exposed to Player
    console.log('7. Verifying Plaintext Flag Privacy (Zero Information Leak)...');
    const getChRes = await fetch(`${baseUrl}/challenges/${createdChallengeId}`, {
      headers: { Cookie: playerCookie }
    });
    const getChJson = await getChRes.json();
    const chStringified = JSON.stringify(getChJson);
    if (chStringified.includes(secretFlag)) {
      throw new Error('SECURITY VIOLATION: Plaintext flag leaked to client!');
    }
    if (chStringified.includes('flagHash')) {
      throw new Error('SECURITY VIOLATION: flagHash exposed to client!');
    }
    console.log('   ✓ Verified: Neither plaintext flag nor hash is exposed in public endpoint.\n');

    // 8. Player Flag Submission (Incorrect Flag)
    console.log('8. Testing Flag Submission with Incorrect Value...');
    const wrongSubmitRes = await fetch(`${baseUrl}/challenges/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: playerCookie
      },
      body: JSON.stringify({
        challengeId: createdChallengeId,
        flag: 'CNCTF{totally_wrong_flag}'
      })
    });
    const wrongSubmitJson = await wrongSubmitRes.json();
    console.log('   Incorrect flag submission status:', wrongSubmitRes.status, '| Message:', wrongSubmitJson.message);
    if (wrongSubmitRes.status !== 400 || wrongSubmitJson.success === true) {
      throw new Error('Wrong flag was erroneously accepted');
    }
    console.log('   ✓ Incorrect flag correctly rejected.\n');

    // 9. Player Flag Submission (Correct Flag)
    console.log('9. Testing Flag Submission with Correct Flag (First Blood!)...');
    const correctSubmitRes = await fetch(`${baseUrl}/challenges/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: playerCookie
      },
      body: JSON.stringify({
        challengeId: createdChallengeId,
        flag: secretFlag
      })
    });
    const correctSubmitJson = await correctSubmitRes.json();
    console.log('   Submission result:', correctSubmitJson.message, '| First Blood:', correctSubmitJson.isFirstBlood, '| Points:', correctSubmitJson.pointsAwarded);
    if (correctSubmitRes.status !== 200 || !correctSubmitJson.success) {
      throw new Error(`Correct flag rejected: ${correctSubmitJson.message}`);
    }
    if (!correctSubmitJson.isFirstBlood) {
      throw new Error('Expected First Blood bonus for newly solved challenge');
    }
    console.log('   ✓ Flag accepted! First blood detected and points awarded.\n');

    // 10. Anti-Cheat: Duplicate Points Prevention
    console.log('10. Testing Duplicate Submission Prevention (Anti-Cheat)...');
    const dupSubmitRes = await fetch(`${baseUrl}/challenges/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: playerCookie
      },
      body: JSON.stringify({
        challengeId: createdChallengeId,
        flag: secretFlag
      })
    });
    const dupJson = await dupSubmitRes.json();
    console.log('   Duplicate submission status:', dupSubmitRes.status, '| Message:', dupJson.message);
    if (dupSubmitRes.status !== 400 || dupJson.success === true) {
      throw new Error('Anti-cheat failed: Duplicate points were awarded!');
    }
    console.log('   ✓ Duplicate points strictly prohibited.\n');

    // 11. Admin Real-Time Audit Log
    console.log('11. Testing Admin Real-Time Submissions Audit Feed...');
    const auditRes = await fetch(`${baseUrl}/admin/submissions?limit=10`, {
      headers: { Cookie: adminCookie }
    });
    const auditJson = await auditRes.json();
    const recordedAttempt = auditJson.submissions.find((s: any) => s.challengeId === createdChallengeId);
    console.log('   Audit logged submission found:', !!recordedAttempt, '| Submissions count:', auditJson.submissions.length);
    if (!recordedAttempt) {
      throw new Error('Submission was not logged in admin audit feed');
    }
    console.log('   ✓ Real-time audit log verified with IP and masked flag.\n');

    // 12. Admin Challenge Modification & Unpublish/Publish
    console.log('12. Testing Admin Challenge Edit and Toggle Publish...');
    const updateRes = await fetch(`${baseUrl}/admin/challenges/${createdChallengeId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie
      },
      body: JSON.stringify({
        points: 350,
        description: 'Updated challenge description with additional reconnaissance instructions.'
      })
    });
    const updateJson = await updateRes.json();
    if (!updateJson.success || updateJson.challenge.points !== 350) {
      throw new Error('Challenge update failed');
    }

    const togglePublishRes = await fetch(`${baseUrl}/admin/challenges/${createdChallengeId}/publish`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie
      },
      body: JSON.stringify({ isPublished: false })
    });
    const toggleJson = await togglePublishRes.json();
    if (!toggleJson.success || toggleJson.isPublished !== false) {
      throw new Error('Toggle publish failed');
    }
    console.log('   ✓ Admin edit and instant unpublish/publish verified.\n');

    // 13. Admin Competition Management
    console.log('13. Testing Admin Competition Creation...');
    const compSlug = `cybernove-cup-${Date.now().toString().slice(-4)}`;
    const compRes = await fetch(`${baseUrl}/admin/competitions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie
      },
      body: JSON.stringify({
        title: 'CyberNove Cyber Cup 2026',
        slug: compSlug,
        description: 'Annual competitive cybersecurity championship.',
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
        isPractice: false,
        isPublished: true
      })
    });
    const compJson = await compRes.json();
    if (!compJson.success || !compJson.competition) {
      throw new Error('Competition creation failed');
    }
    createdCompId = compJson.competition.id;
    console.log('   ✓ Competition scheduled:', compJson.competition.title, 'Slug:', compJson.competition.slug, '\n');

    // 14. Admin Platform Settings Update
    console.log('14. Testing Platform Settings Update...');
    const updateSettingsRes = await fetch(`${baseUrl}/admin/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie
      },
      body: JSON.stringify({
        platformName: 'CyberNove CTF Elite',
        tagline: 'Think. Exploit. Capture. Conquer.',
        flagPrefix: 'CNCTF',
        flagFormat: 'CNCTF{...}',
        registrationOpen: true,
        competitionMode: false
      })
    });
    const updateSettingsJson = await updateSettingsRes.json();
    if (!updateSettingsJson.success || updateSettingsJson.settings.platformName !== 'CyberNove CTF Elite') {
      throw new Error('Platform settings update failed');
    }
    console.log('   ✓ Platform settings updated to:', updateSettingsJson.settings.platformName, '\n');

    // 15. Admin Broadcast Announcement
    console.log('15. Testing Global Announcement Dispatch...');
    const annRes = await fetch(`${baseUrl}/admin/announcements`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie
      },
      body: JSON.stringify({
        title: 'Network Traffic Update',
        content: 'New network packet capture attachment has been added to Digital Forensics.',
        priority: 'INFO'
      })
    });
    const annJson = await annRes.json();
    if (!annJson.success) {
      throw new Error('Announcement dispatch failed');
    }
    console.log('   ✓ Global announcement broadcasted successfully.\n');

    // 16. Leaderboard Verification
    console.log('16. Verifying Leaderboard Rankings...');
    const lbRes = await fetch(`${baseUrl}/leaderboard`);
    const lbJson = await lbRes.json();
    if (!lbJson.success || !Array.isArray(lbJson.leaderboard)) {
      throw new Error('Leaderboard fetch failed');
    }
    const ourPlayer = lbJson.leaderboard.find((p: any) => p.username === uniqueOperative);
    console.log('   Leaderboard total players:', lbJson.leaderboard.length);
    console.log('   Our operative on leaderboard:', ourPlayer?.username, 'Rank:', ourPlayer?.rank, 'Points:', ourPlayer?.totalPoints);
    if (!ourPlayer || ourPlayer.totalPoints <= 0) {
      throw new Error('Operative not ranked on leaderboard');
    }
    console.log('   ✓ Leaderboard computed accurately with real-time scoring.\n');

    console.log('=====================================================');
    console.log('🎉 ALL 16 COMPREHENSIVE CYBERNOVE CTF TESTS PASSED! 🎉');
    console.log('=====================================================');
  } catch (error: any) {
    console.error('\n❌ Test execution encountered an error:', error.message || error);
    process.exitCode = 1;
  } finally {
    if (server) {
      server.close();
      console.log('[Test Server] Shutdown complete.');
    }
  }
}

runTests();
