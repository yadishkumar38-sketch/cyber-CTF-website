import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const prisma = new PrismaClient();
const GLOBAL_SALT = process.env.FLAG_GLOBAL_SALT || 'cybernove_default_salt_2026';

function hashFlag(flag: string): string {
  return crypto.createHmac('sha256', GLOBAL_SALT).update(flag.trim()).digest('hex');
}

async function main() {
  console.log('--- Seeding CyberNove CTF Platform Database ---');

  // Clean existing records in correct order
  await prisma.competitionRegistration.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.solve.deleteMany();
  await prisma.unlockedHint.deleteMany();
  await prisma.hint.deleteMany();
  await prisma.userAchievement.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.challenge.deleteMany();
  await prisma.competition.deleteMany();
  await prisma.user.deleteMany();
  await prisma.team.deleteMany();

  // 1. Achievements
  console.log('Seeding achievements...');
  const achievements = await Promise.all([
    prisma.achievement.create({
      data: {
        code: 'FIRST_SOLVE',
        title: 'Signal Acquired',
        description: 'Captured your first flag on the CyberNove platform.',
        icon: 'Flag',
        pointsThreshold: 100
      }
    }),
    prisma.achievement.create({
      data: {
        code: 'FIRST_BLOOD',
        title: '🩸 First Blood',
        description: 'First player to compromise an unsolved challenge.',
        icon: 'Zap',
        pointsThreshold: 250
      }
    }),
    prisma.achievement.create({
      data: {
        code: 'CYBER_OPERATIVE',
        title: 'Cyber Operative',
        description: 'Successfully solved 5 distinct cybersecurity challenges.',
        icon: 'Shield',
        pointsThreshold: 500
      }
    }),
    prisma.achievement.create({
      data: {
        code: 'ELITE_HACKER',
        title: 'Elite Infiltrator',
        description: 'Mastered 10 challenges across diverse CTF categories.',
        icon: 'Award',
        pointsThreshold: 1000
      }
    })
  ]);

  // 2. Teams
  console.log('Seeding teams...');
  const teamAlpha = await prisma.team.create({
    data: {
      name: 'CyberNove Core',
      inviteCode: 'CN-CORE-900',
      captainId: 'admin_user_id'
    }
  });

  const teamBeta = await prisma.team.create({
    data: {
      name: 'Binary Phantoms',
      inviteCode: 'BIN-PHANTOM-77',
      captainId: 'phantom_lead'
    }
  });

  // 3. Users
  console.log('Seeding users...');
  const pwHash = await bcrypt.hash('CyberNove#2026', 10);

  const admin = await prisma.user.create({
    data: {
      username: 'cybernove_admin',
      fullName: 'CyberNove Admin',
      email: 'admin@cybernove.org',
      passwordHash: pwHash,
      role: 'ADMIN',
      avatar: '/avatars/cyber-admin.svg',
      bio: 'CyberNove CTF Platform Founder & Lead Red Team Architect.',
      isVerified: true,
      isActive: true,
      teamId: teamAlpha.id
    }
  });

  const player1 = await prisma.user.create({
    data: {
      username: 'shadow_runner',
      fullName: 'Aarav Sharma',
      email: 'player1@cybernove.org',
      passwordHash: pwHash,
      role: 'PLAYER',
      avatar: '/avatars/cyber-1.svg',
      bio: 'Reverse engineering specialist and binary exploitation enthusiast.',
      isVerified: true,
      isActive: true,
      teamId: teamAlpha.id
    }
  });

  const player2 = await prisma.user.create({
    data: {
      username: 'byte_ninja',
      fullName: 'Priya Nair',
      email: 'player2@cybernove.org',
      passwordHash: pwHash,
      role: 'PLAYER',
      avatar: '/avatars/cyber-2.svg',
      bio: 'Web app hacker. Constantly hunting for zero-day deserialization vulnerabilities.',
      isVerified: true,
      isActive: true,
      teamId: teamBeta.id
    }
  });

  const player3 = await prisma.user.create({
    data: {
      username: 'crypto_valkyrie',
      fullName: 'Ananya Verma',
      email: 'player3@cybernove.org',
      passwordHash: pwHash,
      role: 'PLAYER',
      avatar: '/avatars/cyber-3.svg',
      bio: 'Applied cryptography researcher. Factoring semi-primes before morning coffee.',
      isVerified: true,
      isActive: true,
      teamId: teamBeta.id
    }
  });

  const player4 = await prisma.user.create({
    data: {
      username: 'zero_day_ghost',
      fullName: 'Rohan Patel',
      email: 'player4@cybernove.org',
      passwordHash: pwHash,
      role: 'PLAYER',
      avatar: '/avatars/cyber-4.svg',
      bio: 'Digital forensics & incident response expert.',
      isVerified: true,
      isActive: true
    }
  });

  // 4. Competitions
  console.log('Seeding competitions...');
  const now = new Date();
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const fiveDaysLater = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  const tenDaysLater = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
  const fourteenDaysLater = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const compActive = await prisma.competition.create({
    data: {
      title: 'CyberNove Inaugural CTF 2026',
      slug: 'cybernove-inaugural-2026',
      description: 'The premier national cybersecurity competition hosted by CyberNove. Test your skills across Web, Crypto, Pwn, Reverse Engineering, and Forensics.',
      rules: '1. No DoS/DDoS against infrastructure.\n2. Do not share flags between competitors.\n3. Dynamic scoring is enabled for selected targets.\n4. Have fun and hack ethically!',
      bannerUrl: '/banners/inaugural-ctf.png',
      startTime: twoDaysAgo,
      endTime: fiveDaysLater,
      status: 'ACTIVE',
      leaderboardVisible: true,
      showParticipantNames: true,
      liveLeaderboardEnabled: true,
      isPublished: true,
      isPractice: false
    }
  });

  // Register all seeded players for compActive (including zero_day_ghost with 0 pts / 0 solves!)
  await prisma.competitionRegistration.createMany({
    data: [
      { competitionId: compActive.id, userId: player1.id },
      { competitionId: compActive.id, userId: player2.id },
      { competitionId: compActive.id, userId: player3.id },
      { competitionId: compActive.id, userId: player4.id }
    ]
  });

  const compUpcoming = await prisma.competition.create({
    data: {
      title: 'Winter Cyber Siege Invitational',
      slug: 'winter-siege-2026',
      description: 'An advanced, high-stakes invitational CTF designed for elite defensive and offensive security specialists.',
      rules: 'Strict rules of engagement apply. Automated fuzzing permitted only on designated sandboxes.',
      bannerUrl: '/banners/winter-siege.png',
      startTime: tenDaysLater,
      endTime: fourteenDaysLater,
      status: 'UPCOMING',
      leaderboardVisible: true,
      showParticipantNames: true,
      liveLeaderboardEnabled: true,
      isPublished: true,
      isPractice: false
    }
  });

  // Announcements
  await prisma.announcement.create({
    data: {
      competitionId: compActive.id,
      title: 'Competition Status: LIVE',
      content: 'CyberNove Inaugural CTF 2026 is officially live! Flag submission portal open. First Blood bonuses are in effect.',
      priority: 'INFO'
    }
  });

  await prisma.announcement.create({
    data: {
      competitionId: compActive.id,
      title: 'Challenge Hint Released',
      content: 'A new hint has been unlocked for "Caesar\'s Matrix Cipher". Check the hints tab.',
      priority: 'WARNING'
    }
  });

  // 5. Challenges
  console.log('Seeding challenges across 9 categories...');

  const ch1 = await prisma.challenge.create({
    data: {
      title: 'SQLi Injection Portal',
      slug: 'sqli-injection-portal',
      description: `### Target Reconnaissance
Our intelligence detected a legacy administrative login gateway running vulnerable database queries without prepared statements.

**Target Directive:**
Bypass the authentication barrier and retrieve the hidden administrative secret token located in the \`flags\` table.

**Endpoint Simulation:**
\`\`\`sql
SELECT * FROM users WHERE username = '\$USER' AND password = '\$PASS';
\`\`\`
Craft a payload that forces the expression to evaluate to true or extract the flag string from the database.`,
      category: 'Web Exploitation',
      difficulty: 'EASY',
      points: 100,
      initialPoints: 100,
      minPoints: 50,
      isDynamicScoring: true,
      flagHash: hashFlag('CNCTF{sql_1nj3ct10n_m4st3r_992}'),
      author: '0xGhost',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "Try a classic tautology: ' OR '1'='1' --", penalty: 15, order: 1 },
          { content: "Check the flag table via: ' UNION SELECT null, flag, null FROM flags --", penalty: 25, order: 2 }
        ]
      }
    }
  });

  const ch2 = await prisma.challenge.create({
    data: {
      title: 'JWT Header Algorithm Confusion',
      slug: 'jwt-header-algorithm-confusion',
      description: `### Vulnerability Analysis
The target microservice authenticates requests using JSON Web Tokens (JWT). However, the parser naively trusts the \`alg\` header specified in incoming tokens without enforcing the signature verification scheme.

**Target Directive:**
Craft an unverified JWT with the \`"alg": "none"\` algorithm or tamper with the user role payload to escalate privileges to \`role: "root_admin"\`.

**Sample Token Structure:**
\`\`\`json
{
  "alg": "HS256",
  "typ": "JWT"
}
.
{
  "user": "guest",
  "role": "visitor"
}
\`\`\``,
      category: 'Web Exploitation',
      difficulty: 'MEDIUM',
      points: 200,
      initialPoints: 200,
      minPoints: 100,
      isDynamicScoring: true,
      flagHash: hashFlag('CNCTF{jw7_n0n3_4lg0r17hm_byp455}'),
      author: 'CyberNove Red Team',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "Set the header to {'alg': 'none', 'typ': 'JWT'} and omit the signature trailing dot or leave it blank.", penalty: 30, order: 1 }
        ]
      }
    }
  });

  const ch3 = await prisma.challenge.create({
    data: {
      title: "Caesar's Matrix Cipher",
      slug: 'caesars-matrix-cipher',
      description: `### Intercepted Cryptographic Transmission
Our signals intelligence team intercepted an encrypted communication stream between suspected threat actors. Accompanying the hex dump was a Python decryption stub.

Download the challenge attachment below and analyze the 2x2 Hill Cipher matrix transformation modulo 26.`,
      category: 'Cryptography',
      difficulty: 'MEDIUM',
      points: 150,
      initialPoints: 150,
      minPoints: 75,
      isDynamicScoring: false,
      flagHash: hashFlag('CNCTF{sub5t1tut10n_c1ph3rs_4r3_cl4ss1c}'),
      author: 'CyberNove Crypto Ops',
      attachmentUrl: '/api/attachments/caesar_matrix.py',
      attachmentName: 'caesar_matrix.py',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "The hex string 434e435446... converts directly to ASCII characters.", penalty: 20, order: 1 }
        ]
      }
    }
  });

  const ch4 = await prisma.challenge.create({
    data: {
      title: 'RSA Small Public Exponent Attack',
      slug: 'rsa-small-public-exponent-attack',
      description: `### Cryptanalysis Mission
An adversary encrypted a high-value flag using RSA with public parameters:
- \`e = 3\`
- \`n\` = 2048-bit modulus
- \`c\` = ciphertext integer

Because \`e = 3\` and the message was not padded using OAEP, the encrypted message \(m^3 < n\).

**Target Directive:**
Compute the exact integer cube root of \(c\) in Python using decimal or integer binary search to recover the plaintext flag.`,
      category: 'Cryptography',
      difficulty: 'HARD',
      points: 300,
      initialPoints: 300,
      minPoints: 150,
      isDynamicScoring: true,
      flagHash: hashFlag('CNCTF{rs4_w34k_publ1c_3xp0n3nt_pwn3d}'),
      author: 'CryptoValkyrie',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "In Python: use sympy.integer_nthroot(c, 3) or gmpy2.iroot(c, 3).", penalty: 40, order: 1 }
        ]
      }
    }
  });

  const ch5 = await prisma.challenge.create({
    data: {
      title: 'Network Traffic Extraction',
      slug: 'network-traffic-extraction',
      description: `### Forensics Incident Report
A compromised internal node transmitted sensitive data over unencrypted HTTP channels. Our Intrusion Detection System caught the raw TCP stream packets.

Download the packet stream capture log file below. Inspect the headers and JSON payload to uncover the stolen authorization credential.`,
      category: 'Digital Forensics',
      difficulty: 'EASY',
      points: 100,
      initialPoints: 100,
      minPoints: 50,
      isDynamicScoring: false,
      flagHash: hashFlag('CNCTF{pcap_an4lys1s_f0und_th3_cr3ds}'),
      author: 'DFIR Vanguard',
      attachmentUrl: '/api/attachments/network_traffic_dump.txt',
      attachmentName: 'network_traffic_dump.txt',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "Search the log for auth_token or JSON payload keys.", penalty: 10, order: 1 }
        ]
      }
    }
  });

  const ch6 = await prisma.challenge.create({
    data: {
      title: 'ELF Binary Keygen',
      slug: 'elf-binary-keygen',
      description: `### Reverse Engineering Assignment
We retrieved an ELF executable from a rogue security terminal. The program asks for a 36-character license key before decrypting its payload.

Download the attached C decompilation source snippet. Identify the validation logic to reconstruct the accepted key.`,
      category: 'Reverse Engineering',
      difficulty: 'MEDIUM',
      points: 250,
      initialPoints: 250,
      minPoints: 100,
      isDynamicScoring: true,
      flagHash: hashFlag('CNCTF{x86_d1s4ss3mbly_str1ngs_rev34l}'),
      author: '0xVoid',
      attachmentUrl: '/api/attachments/keygen_sample.c',
      attachmentName: 'keygen_sample.c',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "Look at the commented serial check and static string constants.", penalty: 25, order: 1 }
        ]
      }
    }
  });

  const ch7 = await prisma.challenge.create({
    data: {
      title: 'Buffer Overflow 101: ret2win',
      slug: 'buffer-overflow-101-ret2win',
      description: `### Binary Exploitation (Pwn)
A 32-bit x86 Linux binary contains an unchecked \`gets()\` call reading into a 64-byte stack buffer.
Address of \`win()\` function: \`0x08048536\`.

**Task:**
Calculate the RIP/EIP offset (64 bytes buffer + 4/8 bytes saved frame pointer) and overwrite the return address to redirect execution to \`win()\`.`,
      category: 'Binary Exploitation',
      difficulty: 'HARD',
      points: 350,
      initialPoints: 350,
      minPoints: 150,
      isDynamicScoring: true,
      flagHash: hashFlag('CNCTF{b0f_r3t2w1n_ov3rwr1t3_31337}'),
      author: 'PwnMaster',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "Payload length: 'A' * 68 + p32(0x08048536).", penalty: 50, order: 1 }
        ]
      }
    }
  });

  const ch8 = await prisma.challenge.create({
    data: {
      title: 'The Phantom Operator',
      slug: 'the-phantom-operator',
      description: `### Open Source Intelligence (OSINT)
An elusive hacktivist operative posted a high-resolution photograph taken from a rooftop vantage point.
In the background, a distinctive telecommunication tower and the peak of Mount Rainier are visible at bearing 142 degrees.

**Target Directive:**
Identify the city and coordinates of the rooftop observation deck. The flag format is \`CNCTF{0s1nt_g30l0c4t10n_tr4ck3d}\`.`,
      category: 'OSINT',
      difficulty: 'EASY',
      points: 100,
      initialPoints: 100,
      minPoints: 50,
      isDynamicScoring: false,
      flagHash: hashFlag('CNCTF{0s1nt_g30l0c4t10n_tr4ck3d}'),
      author: 'CyberNove Intel',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "Cross-reference the view angle with Space Needle observation decks in Seattle.", penalty: 15, order: 1 }
        ]
      }
    }
  });

  const ch9 = await prisma.challenge.create({
    data: {
      title: 'Hidden in Plain Pixels',
      slug: 'hidden-in-plain-pixels',
      description: `### Steganographic Carrier Analysis
A suspicious PNG image file was attached to an phishing email. Visual examination shows a standard matrix cyber wallpaper, but least-significant bit (LSB) encoding was used to conceal an ASCII payload across the Red channel.

**Target Directive:**
Extract the least significant bits of the image pixels to uncover the flag string.`,
      category: 'Steganography',
      difficulty: 'MEDIUM',
      points: 150,
      initialPoints: 150,
      minPoints: 75,
      isDynamicScoring: false,
      flagHash: hashFlag('CNCTF{lsb_st3g0_h1dd3n_1n_pl41n_s1ght}'),
      author: 'PixelShifter',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "Use zsteg, StegSolve, or a Python PIL script reading bit 0 of red pixels.", penalty: 20, order: 1 }
        ]
      }
    }
  });

  const ch10 = await prisma.challenge.create({
    data: {
      title: 'Terminal Jailbreak Protocol',
      slug: 'terminal-jailbreak-protocol',
      description: `### Restricted Shell Breakout
You are placed inside an extremely restricted rbash environment. Characters like \`/\`, \`*\`, \`cat\`, \`sh\`, and \`bash\` are blacklisted by an audit shim.

**Target Directive:**
Leverage built-in shell utilities like \`vi\`, \`less\`, or python one-liners to spawn an unrestricted sub-process and read \`/flag.txt\`.`,
      category: 'Miscellaneous',
      difficulty: 'MEDIUM',
      points: 200,
      initialPoints: 200,
      minPoints: 100,
      isDynamicScoring: false,
      flagHash: hashFlag('CNCTF{b4sh_j41lbr34k_succ3ss}'),
      author: 'CyberNove Ops',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "In vi/vim, enter command mode and execute :!sh or :set shell=/bin/sh", penalty: 25, order: 1 }
        ]
      }
    }
  });

  const ch11 = await prisma.challenge.create({
    data: {
      title: 'Remediate the Race Condition',
      slug: 'remediate-the-race-condition',
      description: `### Secure Code Review & Concurrency
A banking microservice allowed users to initiate simultaneous withdrawals from multiple parallel threads, exploiting a Time-of-Check to Time-of-Use (TOCTOU) vulnerability before the database balance updated.

**Target Directive:**
Analyze the vulnerability in the transaction pipeline and submit the verified secure mutex lock token.`,
      category: 'Secure Coding',
      difficulty: 'INSANE',
      points: 500,
      initialPoints: 500,
      minPoints: 250,
      isDynamicScoring: true,
      flagHash: hashFlag('CNCTF{c0ncurr3ncy_mut3x_l0ck_s3cur3}'),
      author: 'Lead AppSec',
      competitionId: compActive.id,
      hints: {
        create: [
          { content: "Ensure transactions use SELECT ... FOR UPDATE or Redis distributed redlocks.", penalty: 50, order: 1 }
        ]
      }
    }
  });

  // 6. Solves & Submissions for realistic leaderboard rankings
  console.log('Seeding initial solves and leaderboard records...');

  // Player 1 solves ch1 (First Blood!), ch5, ch6
  await prisma.solve.create({
    data: {
      userId: player1.id,
      challengeId: ch1.id,
      competitionId: compActive.id,
      pointsAwarded: 125, // with first blood bonus
      isFirstBlood: true,
      solvedAt: new Date(now.getTime() - 36 * 60 * 60 * 1000)
    }
  });

  await prisma.solve.create({
    data: {
      userId: player1.id,
      challengeId: ch5.id,
      competitionId: compActive.id,
      pointsAwarded: 100,
      isFirstBlood: true,
      solvedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000)
    }
  });

  await prisma.solve.create({
    data: {
      userId: player1.id,
      challengeId: ch6.id,
      competitionId: compActive.id,
      pointsAwarded: 250,
      isFirstBlood: true,
      solvedAt: new Date(now.getTime() - 10 * 60 * 60 * 1000)
    }
  });

  // Player 2 solves ch1, ch2 (First Blood!), ch8
  await prisma.solve.create({
    data: {
      userId: player2.id,
      challengeId: ch1.id,
      competitionId: compActive.id,
      pointsAwarded: 100,
      isFirstBlood: false,
      solvedAt: new Date(now.getTime() - 30 * 60 * 60 * 1000)
    }
  });

  await prisma.solve.create({
    data: {
      userId: player2.id,
      challengeId: ch2.id,
      competitionId: compActive.id,
      pointsAwarded: 225,
      isFirstBlood: true,
      solvedAt: new Date(now.getTime() - 18 * 60 * 60 * 1000)
    }
  });

  await prisma.solve.create({
    data: {
      userId: player2.id,
      challengeId: ch8.id,
      competitionId: compActive.id,
      pointsAwarded: 100,
      isFirstBlood: true,
      solvedAt: new Date(now.getTime() - 8 * 60 * 60 * 1000)
    }
  });

  // Player 3 solves ch3 (First Blood!), ch4
  await prisma.solve.create({
    data: {
      userId: player3.id,
      challengeId: ch3.id,
      competitionId: compActive.id,
      pointsAwarded: 175,
      isFirstBlood: true,
      solvedAt: new Date(now.getTime() - 20 * 60 * 60 * 1000)
    }
  });

  await prisma.solve.create({
    data: {
      userId: player3.id,
      challengeId: ch4.id,
      competitionId: compActive.id,
      pointsAwarded: 300,
      isFirstBlood: true,
      solvedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000)
    }
  });

  // Give initial achievements to users
  await prisma.userAchievement.create({
    data: { userId: player1.id, achievementId: achievements[0].id }
  });
  await prisma.userAchievement.create({
    data: { userId: player1.id, achievementId: achievements[1].id }
  });
  await prisma.userAchievement.create({
    data: { userId: player2.id, achievementId: achievements[0].id }
  });

  // Seed sample submissions for admin audit
  await prisma.submission.create({
    data: {
      userId: player1.id,
      challengeId: ch1.id,
      competitionId: compActive.id,
      submittedFlag: 'CNCTF{***992}',
      isCorrect: true,
      pointsAwarded: 125,
      isFirstBlood: true,
      ipAddress: '127.0.0.1',
      submittedAt: new Date(now.getTime() - 36 * 60 * 60 * 1000)
    }
  });

  await prisma.submission.create({
    data: {
      userId: player2.id,
      challengeId: ch1.id,
      competitionId: compActive.id,
      submittedFlag: 'CNCTF{wrong_flag_test}',
      isCorrect: false,
      pointsAwarded: 0,
      isFirstBlood: false,
      ipAddress: '192.168.1.45',
      submittedAt: new Date(now.getTime() - 31 * 60 * 60 * 1000)
    }
  });

  // Platform Settings
  console.log('Seeding default platform settings...');
  await prisma.platformSetting.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      platformName: 'CyberNove CTF',
      tagline: 'Think. Exploit. Capture. Conquer.',
      flagPrefix: 'CNCTF',
      flagFormat: 'CNCTF{...}',
      registrationOpen: true,
      competitionMode: false
    }
  });

  console.log('--- CyberNove CTF Database Seeded Successfully! ---');
  console.log('Default Accounts:');
  console.log('1. Admin: admin@cybernove.org / CyberNove#2026');
  console.log('2. Player: player1@cybernove.org / CyberNove#2026');
  console.log('3. Player: player2@cybernove.org / CyberNove#2026');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
