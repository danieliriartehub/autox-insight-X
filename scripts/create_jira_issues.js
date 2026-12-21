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
const projectKey = config.JIRA_PROJECT_KEY;

const credentials = `${email}:${token}`;
const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`;
const headers = {
  'Authorization': authHeader,
  'Content-Type': 'application/json',
  'Accept': 'application/json'
};

// Target Epic and Story issuetype IDs from the validation script
const EPIC_TYPE_ID = '10118';
const STORY_TYPE_ID = '10120';

// Target Assignee Account ID for Edwin Flores Sanchez
const ASSIGNEE_ACCOUNT_ID = '615b12b4289a54006a07b729';

// 1. Definition of Epics
const epicsDefinition = [
  {
    ref: 'EPIC_1',
    summary: 'EPIC: Gestión y Entrenamiento de Modelos Predictivos (XGBoost)',
    description: 'Abarca el desarrollo, entrenamiento, validación (wMAPE y MAPE alta rotación) y gating del modelo de predicción de demanda de repuestos (demand-forecast v3) basado en kilometraje e historial de órdenes de trabajo (OTs 2023-2026).'
  },
  {
    ref: 'EPIC_2',
    summary: 'EPIC: Integración de Datos y Backend (FastAPI + Supabase)',
    description: 'Implementación del backend en FastAPI (Railway), procesos de ETL transaccional y persistencia en base de datos PostgreSQL (Supabase). Incluye seguridad vía JWT.'
  },
  {
    ref: 'EPIC_3',
    summary: 'EPIC: Visualización de Analítica y Reportes SCM (Frontend React)',
    description: 'Desarrollo de la interfaz de usuario en React con TypeScript, Vite, shadcn/ui y TanStack Router. Visualización del Centro de Comando con gráficos interactivos usando Recharts.'
  },
  {
    ref: 'EPIC_4',
    summary: 'EPIC: Gestión Inteligente de Abastecimiento y Órdenes de Compra',
    description: 'Módulo SCM para cruzar inventario actual vs proyecciones de demanda por IA, generando sugerencias automatizadas y permitiendo la persistencia de Órdenes de Compra (OC).'
  }
];

// 2. Definition of User Stories
const userStoriesDefinition = [
  // --- EPIC 1 ---
  {
    epicRef: 'EPIC_1',
    summary: 'US: Proyección de Demanda de Repuestos según Kilometraje',
    role: 'Analista de Inventario de bpA Motors',
    action: 'obtener una predicción de demanda de repuestos ingresando el kilometraje del vehículo y el SKU',
    benefit: 'anticipar las necesidades de stock basándome en modelos matemáticos y evitar quiebres de inventario',
    criteria: [
      'El sistema debe permitir ingresar un SKU de repuesto y el kilometraje estimado.',
      'El modelo XGBoost (demand-forecast v3) debe retornar la cantidad sugerida de unidades demandadas.',
      'El backend debe responder en menos de 500ms al consultar la predicción.'
    ]
  },
  {
    epicRef: 'EPIC_1',
    summary: 'US: Indicador Dinámico de Confianza de Predicción',
    role: 'Planificador de Supply Chain',
    action: 'visualizar un indicador del nivel de confianza de la predicción basado en densidad de datos históricos del SKU',
    benefit: 'discriminar entre predicciones confiables y extrapolaciones de baja rotación para tomar decisiones con menor riesgo',
    criteria: [
      'Calcular la confianza dinámicamente en base al volumen histórico del SKU y la magnitud de la predicción.',
      'Si el nivel de confianza es superior o igual al 80%, mostrar la etiqueta "Alta Confiabilidad".',
      'Si el nivel de confianza es inferior al 80%, mostrar una advertencia de "Baja Confiabilidad / Extrapolación".'
    ]
  },
  {
    epicRef: 'EPIC_1',
    summary: 'US: Centro de Reentrenamiento Manual con Gating de Calidad',
    role: 'Administrador del Sistema / Ingeniero MLOps',
    action: 'ejecutar el reentrenamiento manual del modelo XGBoost desde la UI aplicando un control de calidad',
    benefit: 'mantener las predicciones actualizadas con el historial de OTs más reciente sin degradar la precisión del modelo en producción',
    criteria: [
      'Proveer un botón de reentrenamiento en el frontend que invoque el endpoint del backend /api/v1/ml/retrain.',
      'Calcular y validar las métricas wMAPE y MAPE de alta rotación (SKUs con demanda >= 5).',
      'El sistema debe bloquear el despliegue del modelo reentrenado si el error supera el umbral establecido (Gating de calidad).'
    ]
  },
  // --- EPIC 2 ---
  {
    epicRef: 'EPIC_2',
    summary: 'US: Sincronización y ETL de Órdenes de Trabajo (2023-2026)',
    role: 'Ingeniero de Datos',
    action: 'ejecutar un proceso de ETL automatizado para extraer, limpiar e integrar los datos históricos de OTs a Supabase',
    benefit: 'garantizar que el modelo XGBoost se entrene sobre datos consistentes, limpios y actualizados',
    criteria: [
      'El proceso debe extraer datos transaccionales del periodo 2023 a 2026.',
      'Debe limpiar nulos, corregir tipos de datos y estructurar el dataset en Supabase.',
      'Debe reportar anomalías en registros de OTs incompletas.'
    ]
  },
  {
    epicRef: 'EPIC_2',
    summary: 'US: Autenticación y Seguridad en Endpoints Críticos (JWT)',
    role: 'Desarrollador de Seguridad',
    action: 'validar el token JWT de Supabase en los endpoints de reentrenamiento y generación de órdenes de compra del backend FastAPI',
    benefit: 'asegurar que operaciones de negocio críticas y consumo de infraestructura de ML solo sean ejecutados por usuarios autorizados',
    criteria: [
      'Endpoints /api/v1/ml/retrain y /api/v1/purchase-orders/generate deben validar el header Authorization con JWT de Supabase.',
      'Retornar HTTP 401 Unauthorized si el token es inválido o ha expirado.'
    ]
  },
  // --- EPIC 3 ---
  {
    epicRef: 'EPIC_3',
    summary: 'US: Panel de Control y Salud del Modelo',
    role: 'Gerente de SCM',
    action: 'visualizar un banner en el frontend con el estado de salud y métricas de error (wMAPE, MAPE) del modelo de ML en tiempo real',
    benefit: 'conocer de manera inmediata el rendimiento operativo de la IA y su disponibilidad',
    criteria: [
      'Mostrar un banner en el Centro de Comando predictivo (`src/routes/prediccion.tsx`).',
      'Mostrar indicador verde de "Online" o rojo de "Error" según la respuesta del backend (`GET /api/v1/ml/status`).',
      'Explicar en un tooltip por qué se usa wMAPE en lugar de MAPE clásico debido a la intermitencia de demanda.'
    ]
  },
  {
    epicRef: 'EPIC_3',
    summary: 'US: Gráficos de Demanda y Proyección Interactivos',
    role: 'Operador del Taller bpA Motors',
    action: 'ver gráficos comparativos de la demanda histórica frente a las proyecciones calculadas por el modelo predictivo',
    benefit: 'analizar visualmente las desviaciones de inventario y tendencias estacionales del taller',
    criteria: [
      'Utilizar la librería Recharts para representar series de tiempo de demanda por SKU.',
      'Soportar filtros por categoría de repuesto e intervalos temporales.'
    ]
  },
  // --- EPIC 4 ---
  {
    epicRef: 'EPIC_4',
    summary: 'US: Sugerencia Inteligente de Órdenes de Compra',
    role: 'Planificador de Compras',
    action: 'visualizar una lista de sugerencias de compra automáticas cruzando el stock actual con la proyección de demanda de la IA',
    benefit: 'comprar exactamente lo necesario, minimizando costos de almacenamiento y agilizando la cadena de suministro',
    criteria: [
      'El backend debe cruzar inventario actual (Supabase) con la demanda inferida por XGBoost.',
      'Presentar la lista ordenada por prioridad de abastecimiento (repuestos críticos primero).'
    ]
  },
  {
    epicRef: 'EPIC_4',
    summary: 'US: Generación y Persistencia de Órdenes de Compra (OC)',
    role: 'Encargado de Compras',
    action: 'generar y confirmar la orden de compra desde el frontend persistiendo los registros en la base de datos Supabase',
    benefit: 'automatizar el flujo de abastecimiento y mantener sincronizado el estado transaccional del negocio',
    criteria: [
      'Al confirmar, se debe registrar el detalle de la OC en la tabla `orden_compra_detalle` de Supabase.',
      'Mostrar notificación de éxito en la interfaz utilizando Sonner.',
      'Actualizar el stock de forma lógica o marcar los productos como "en tránsito".'
    ]
  }
];

// Helper to format Jira Description to ADF (Atlassian Document Format) for API v3
function formatDescription(role, action, benefit, criteria) {
  const criteriaListItems = criteria.map(c => ({
    type: 'listItem',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: c }]
      }
    ]
  }));

  return {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Formato Historia de Usuario:', marks: [{ type: 'strong' }] }
        ]
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Como ' },
          { type: 'text', text: role, marks: [{ type: 'em' }] },
          { type: 'text', text: ', ' }
        ]
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'quiero ' },
          { type: 'text', text: action, marks: [{ type: 'em' }] },
          { type: 'text', text: ', ' }
        ]
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'para ' },
          { type: 'text', text: benefit, marks: [{ type: 'em' }] },
          { type: 'text', text: '.' }
        ]
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Criterios de Aceptación:', marks: [{ type: 'strong' }] }
        ]
      },
      {
        type: 'bulletList',
        content: criteriaListItems
      }
    ]
  };
}


function formatEpicDescription(descText) {
  return {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: descText }
        ]
      }
    ]
  };
}

async function createIssue(fields) {
  const url = `https://${host}/rest/api/3/issue`;
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ fields })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }

  return await res.json();
}

async function run() {
  console.log('🚀 Iniciando creación de Épicas e Historias de Usuario en Jira...');
  
  // Verify assignable users first to make sure ASSIGNEE_ACCOUNT_ID is valid or to find other users
  try {
    const searchUrl = `https://${host}/rest/api/3/user/assignable/search?project=${projectKey}`;
    const usersRes = await fetch(searchUrl, { headers });
    if (usersRes.ok) {
      const users = await usersRes.json();
      console.log('👥 Miembros del proyecto disponibles para asignación:');
      users.forEach(u => {
        console.log(`   - ${u.displayName} (${u.emailAddress}) -> accountId: ${u.accountId}`);
      });
    }
  } catch (err) {
    console.warn('⚠️ No se pudo obtener la lista de usuarios asignables:', err.message);
  }

  // Pre-fill with already created Epics keys to prevent duplicates
  const epicMap = {
    'EPIC_1': 'AUT-1',
    'EPIC_2': 'AUT-2',
    'EPIC_3': 'AUT-3',
    'EPIC_4': 'AUT-4'
  };

  console.log('\n🏗️ Fase 1: Creando/Verificando Épicas...');
  for (const epic of epicsDefinition) {
    if (epicMap[epic.ref]) {
      console.log(`🔹 Epic ${epic.ref} ya existe: ${epicMap[epic.ref]} (Saltando creación)`);
      continue;
    }
    console.log(`\n🔹 Creando: ${epic.summary}`);
    try {
      const fields = {
        project: { key: projectKey },
        summary: epic.summary,
        description: formatEpicDescription(epic.description),
        issuetype: { id: EPIC_TYPE_ID }
      };
      
      const result = await createIssue(fields);
      console.log(`   ✅ Creada con éxito! Key: ${result.key}`);
      epicMap[epic.ref] = result.key;
    } catch (error) {
      console.error(`   ❌ Error creando épica:`, error.message);
    }
  }

  console.log('\n🏗️ Fase 2: Creando Historias de Usuario...');
  for (const us of userStoriesDefinition) {

    console.log(`\n🔹 Creando: ${us.summary}`);
    const parentEpicKey = epicMap[us.epicRef];
    if (!parentEpicKey) {
      console.warn(`   ⚠️ Épica padre (${us.epicRef}) no fue creada, se creará sin relación.`);
    }

    try {
      const fields = {
        project: { key: projectKey },
        summary: us.summary,
        description: formatDescription(us.role, us.action, us.benefit, us.criteria),
        issuetype: { id: STORY_TYPE_ID },
        assignee: { accountId: ASSIGNEE_ACCOUNT_ID }
      };

      // In modern Jira Software Cloud, Epic-Story relationship is defined by 'parent' field
      if (parentEpicKey) {
        fields.parent = { key: parentEpicKey };
      }

      const result = await createIssue(fields);
      console.log(`   ✅ Creada con éxito! Key: ${result.key} (Asignada a Edwin Flores Sanchez)`);
    } catch (error) {
      console.error(`   ❌ Error creando historia de usuario:`, error.message);
    }
  }

  console.log('\n🎉 ¡PROCESO FINALIZADO CON ÉXITO!');
}

run();
