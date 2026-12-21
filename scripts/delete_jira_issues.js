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

async function run() {
  const config = loadEnvJira();
  const host = config.JIRA_HOST;
  const email = config.JIRA_USER_EMAIL;
  const token = config.JIRA_API_TOKEN;

  if (!host || !email || !token) {
    console.error('❌ Faltan credenciales en .env.jira');
    process.exit(1);
  }

  const credentials = `${email}:${token}`;
  const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`;
  const headers = {
    'Authorization': authHeader,
    'Accept': 'application/json'
  };

  console.log('🗑️ Iniciar limpieza de incidencias previas (AUT-1 a AUT-25)...');

  for (let i = 1; i <= 25; i++) {
    const key = `AUT-${i}`;
    console.log(`   Eliminando ${key}...`);
    try {
      const url = `https://${host}/rest/api/3/issue/${key}?deleteSubtasks=true`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers
      });

      if (res.status === 204) {
        console.log(`      ✅ ${key} eliminada con éxito.`);
      } else if (res.status === 404) {
        console.log(`      ⚠️ ${key} no existía o ya fue eliminada.`);
      } else {
        const text = await res.text();
        console.error(`      ❌ Error al eliminar ${key}. Status ${res.status}: ${text}`);
      }
    } catch (error) {
      console.error(`      ❌ Error de red al eliminar ${key}:`, error.message);
    }
  }

  console.log('🎉 Limpieza finalizada.');
}

run();
