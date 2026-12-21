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
    // Ignore comments and empty lines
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
  console.log('🔄 Cargando credenciales de .env.jira...');
  const config = loadEnvJira();

  const host = config.JIRA_HOST;
  const email = config.JIRA_USER_EMAIL;
  const token = config.JIRA_API_TOKEN;
  const projectKey = config.JIRA_PROJECT_KEY;
  const boardId = config.JIRA_BOARD_ID;

  if (!host || !email || !token || !projectKey || !boardId) {
    console.error('❌ Falta alguna de las variables requeridas en .env.jira (JIRA_HOST, JIRA_USER_EMAIL, JIRA_API_TOKEN, JIRA_PROJECT_KEY, JIRA_BOARD_ID)');
    process.exit(1);
  }

  console.log(`ℹ️ Configuración detectada:`);
  console.log(`   - Host: https://${host}`);
  console.log(`   - Email: ${email}`);
  console.log(`   - Proyecto: ${projectKey}`);
  console.log(`   - Board ID: ${boardId}`);
  console.log(`   - Token (ofuscado): ${token.substring(0, 10)}... (Longitud: ${token.length})`);

  // Basic Auth header setup
  const credentials = `${email}:${token}`;
  const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`;

  const headers = {
    'Authorization': authHeader,
    'Accept': 'application/json'
  };

  console.log('\n=========================================');
  console.log('🔌 1. Probando Autenticación (/myself)...');
  console.log('=========================================');
  
  let myself;
  try {
    const res = await fetch(`https://${host}/rest/api/3/myself`, { headers });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HTTP ${res.status}: ${text}`);
    }
    myself = await res.json();
    console.log(`✅ Autenticación exitosa!`);
    console.log(`   - Usuario: ${myself.displayName}`);
    console.log(`   - AccountId: ${myself.accountId}`);
    console.log(`   - Email: ${myself.emailAddress}`);
    console.log(`   - Activo: ${myself.active}`);
  } catch (error) {
    console.error(`❌ Error de autenticación:`, error.message);
    console.error(`💡 Por favor, verifica que el Email y el Token de API sean correctos.`);
    process.exit(1);
  }

  console.log('\n=========================================');
  console.log(`📁 2. Verificando Proyecto (${projectKey})...`);
  console.log('=========================================');

  let project;
  try {
    const res = await fetch(`https://${host}/rest/api/3/project/${projectKey}`, { headers });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HTTP ${res.status}: ${text}`);
    }
    project = await res.json();
    console.log(`✅ Acceso al proyecto verificado!`);
    console.log(`   - Nombre: ${project.name}`);
    console.log(`   - ID: ${project.id}`);
    console.log(`   - Project Type Key: ${project.projectTypeKey}`);
  } catch (error) {
    console.error(`❌ Error al acceder al proyecto:`, error.message);
    console.error(`💡 Asegúrate de que el proyecto con clave '${projectKey}' exista y que tu usuario tenga permisos de escritura.`);
    process.exit(1);
  }

  console.log('\n=========================================');
  console.log(`📋 3. Verificando Board Agile (ID: ${boardId})...`);
  console.log('=========================================');

  try {
    const res = await fetch(`https://${host}/rest/agile/1.0/board/${boardId}`, { headers });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HTTP ${res.status}: ${text}`);
    }
    const board = await res.json();
    console.log(`✅ Acceso al Board verificado!`);
    console.log(`   - Nombre: ${board.name}`);
    console.log(`   - Tipo: ${board.type}`);
    console.log(`   - URL: ${board.self}`);
  } catch (error) {
    console.error(`❌ Error al acceder al Board (ID: ${boardId}):`, error.message);
    console.log(`⚠️ Se continuará, pero es posible que el ID del Board no sea el correcto o falten permisos Agile.`);
  }

  console.log('\n=========================================');
  console.log('🔍 4. Identificando tipos de incidencia...');
  console.log('=========================================');

  try {
    const res = await fetch(`https://${host}/rest/api/3/issuetype`, { headers });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HTTP ${res.status}: ${text}`);
    }
    const types = await res.json();
    const epicType = types.find(t => t.name.toLowerCase() === 'epic' || t.name.toLowerCase() === 'épica');
    const storyType = types.find(t => t.name.toLowerCase() === 'story' || t.name.toLowerCase() === 'historia');
    
    console.log(`📊 Tipos de incidencia encontrados:`);
    console.log(`   - Épica/Epic ID: ${epicType ? epicType.id : 'No encontrado (usar fallback)'}`);
    console.log(`   - Historia/Story ID: ${storyType ? storyType.id : 'No encontrado (usar fallback)'}`);
  } catch (error) {
    console.error(`⚠️ No se pudieron listar los tipos de incidencia:`, error.message);
  }

  console.log('\n🚀 ¡CONECTIVIDAD COMPLETA Y VERIFICADA CON ÉXITO!');
}

run();
