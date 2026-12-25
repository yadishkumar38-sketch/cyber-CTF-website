const fs = require('fs');
const path = require('path');
require('dotenv').config();

const schemaPath = path.join(__dirname, '..', 'prisma', 'schema.prisma');
let schema = fs.readFileSync(schemaPath, 'utf8');

const dbUrl = process.env.DATABASE_URL || '';
const isPostgres = dbUrl.startsWith('postgresql://') || dbUrl.startsWith('postgres://');
const targetProvider = isPostgres ? 'postgresql' : 'sqlite';

console.log(`[CyberNove DB Config] DATABASE_URL matches provider: "${targetProvider}"`);

schema = schema.replace(/provider\s*=\s*"(sqlite|postgresql)"/, `provider = "${targetProvider}"`);
fs.writeFileSync(schemaPath, schema, 'utf8');
console.log(`[CyberNove DB Config] prisma/schema.prisma synchronized with provider: "${targetProvider}".`);
