import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function to read and parse .env.jira
function loadEnvJira() {
  const envPath = path.resolve(__dirname, '../.env.jira');
  if (!fs.existsSync(envPath)) {
    console.error(`❌ Archivo no encontrado: ${envPath}`);
    process.exit(1);
  }

  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};
  content.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;

    const parts = trimmed.split('=');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const value = parts.slice(1).join('=').trim();
      env[key] = value;
    }
  });

  return env;
}

const config = loadEnvJira();
const host = config.JIRA_HOST;
const email = config.JIRA_USER_EMAIL;
const token = config.JIRA_API_TOKEN;

const credentials = `${email}:${token}`;
const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`;
const headers = {
  'Authorization': authHeader,
  'Content-Type': 'application/json',
  'Accept': 'application/json'
};

const EDWIN_ACCOUNT_ID = '615b12b4289a54006a07b729';

// Sprint assignments mapping
const sprintAssignments = {
  '151': ['AUT-24', 'AUT-25', 'AUT-26', 'AUT-27'],
  '152': ['AUT-28', 'AUT-29', 'AUT-30', 'AUT-31'],
  '153': ['AUT-32', 'AUT-33', 'AUT-34', 'AUT-35'],
  '154': ['AUT-36', 'AUT-37', 'AUT-38', 'AUT-39']
};

async function updateAssignee(issueKey) {
  const url = `https://${host}/rest/api/3/issue/${issueKey}`;
  const body = {
    fields: {
      assignee: {
        accountId: EDWIN_ACCOUNT_ID
      }
    }
  };

  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
}

async function moveIssuesToSprint(sprintId, issues) {
  const url = `https://${host}/rest/agile/1.0/sprint/${sprintId}/issue`;
  const body = { issues };

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
}

async function run() {
  console.log('🔄 Iniciando actualización de asignado a Edwin Flores Sanchez...');
  for (let i = 24; i <= 39; i++) {
    const key = `AUT-${i}`;
    try {
      await updateAssignee(key);
      console.log(`   ✅ Asignado actualizado para ${key}`);
    } catch (err) {
      console.error(`   ❌ Error al asignar ${key}:`, err.message);
    }
  }

  console.log('\n🔄 Moviendo incidencias a sus Sprints correspondientes...');
  for (const [sprintId, issues] of Object.entries(sprintAssignments)) {
    try {
      await moveIssuesToSprint(sprintId, issues);
      console.log(`   ✅ Sprints actualizados para Sprint ID ${sprintId} (Issues: ${issues.join(', ')})`);
    } catch (err) {
      console.error(`   ❌ Error al mover incidencias al Sprint ${sprintId}:`, err.message);
    }
  }

  console.log('\n🎉 ¡PROCESO DE ASIGNACIÓN Y MOVIMIENTO COMPLETADO CON ÉXITO!');
}

run();
