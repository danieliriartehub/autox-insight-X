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

// Target Epic and Story issuetype IDs from the project scheme
const EPIC_TYPE_ID = '10118';
const STORY_TYPE_ID = '10120';

// Account IDs for Team Members
const ACCOUNTS = {
  EDWIN_FLORES: '615b12b4289a54006a07b729',    // Edwin Flores Sanchez (MLOps Engineer / PM)
  ERICK_ESPINOZA: '712020:eab89b92-8673-4150-b3ae-864ee56918a2', // Erick Jair Espinoza Mayta (Backend / DB Developer)
  ALEJANDRO_ANDRADE: '712020:b2f8a433-6b01-4755-a3cb-b1ebb4a1d865', // Alejandro Andrade (Frontend / UI Developer)
  MATIAS_GASTELU: '712020:8438e249-2ea0-49f1-9fd8-463ec6c8c9dc', // Matias Gastelu (Business/Data Analyst)
  JUAN_SALVATIERRA: '712020:539a840e-f7b9-4d1f-9be3-7f874c7d3332'  // Juan Alonso Salvatierra (Warehouse Integrations Developer)
};

// 1. Definition of AUP Epics
const epicsDefinition = [
  {
    ref: 'EPIC_ROLE_SECURITY',
    summary: 'Aseguramiento de Seguridad y Acceso por Roles (AUP Inicio / Elaboración)',
    description: 'Implementación de esquemas de autenticación y autorización por roles (Administrador, Jefe de Taller, Jefe de Almacén) en el frontend y backend para asegurar la confidencialidad en bpA Motors.'
  },
  {
    ref: 'EPIC_DB_STAGING',
    summary: 'Ingesta de Datos y Base de Datos Relacional de Staging (AUP Elaboración)',
    description: 'Construcción y despliegue del modelo físico relacional en PostgreSQL (Supabase) que conecta de manera lógica los datos de taller con el inventario físico de almacén.'
  },
  {
    ref: 'EPIC_ML_MODEL',
    summary: 'Arquitectura del Modelo Predictivo XGBoost (AUP Elaboración / Construcción)',
    description: 'Desarrollo, optimización, serialización y validación cruzada del modelo matemático demand-forecast v3.0 basado en XGBoost Regressor para la predicción de demanda de repuestos.'
  },
  {
    ref: 'EPIC_UI_Dashboards',
    summary: 'Interfaz Web de Control SCM y Generación de Órdenes de Compra (AUP Construcción)',
    description: 'Desarrollo de pantallas interactivas en React (Dashboard Ejecutivo, Centro de Comando SCM) y automatización del flujo de generación de órdenes de compra.'
  },
  {
    ref: 'EPIC_QUALITY_ASSURANCE',
    summary: 'Aseguramiento de Calidad, Pruebas y Despliegue (AUP Construcción / Transición)',
    description: 'Suite de pruebas de rendimiento (pytest/vitest) y despliegue de los servicios multi-cloud (Vercel, Railway, Supabase) garantizando latencias y coberturas de código.'
  }
];

// 2. Definition of 16 User Stories across 4 Sprints
const userStoriesDefinition = [
  // --- SPRINT 1 ---
  {
    sprint: 1,
    sprintLabel: 'Sprint-1',
    epicRef: 'EPIC_DB_STAGING',
    summary: 'Modelado físico del esquema relacional en PostgreSQL [RF-04, RF-05]',
    role: 'Jefe de Almacén',
    action: 'contar con un modelo físico relacional desplegado en Supabase',
    benefit: 'eliminar el aislamiento de los datos transaccionales del sistema legacy y estructurar las existencias de repuestos',
    criteria: [
      'Crear las tablas estado_ot, auto, repuesto, orden_trabajo, ot_repuesto, usuario y stock.',
      'Configurar las llaves primarias, foráneas e índices para optimizar consultas del taller.',
      'Verificar la integridad referencial ejecutando scripts DDL definidos en Supabase.'
    ],
    assignee: ACCOUNTS.ERICK_ESPINOZA
  },
  {
    sprint: 1,
    sprintLabel: 'Sprint-1',
    epicRef: 'EPIC_DB_STAGING',
    summary: 'Carga y limpieza manual de datos históricos desde archivos CSV [RF-04]',
    role: 'Jefe de Taller',
    action: 'cargar el histórico transaccional de órdenes de trabajo (OTs 2023-2026) a Supabase mediante carga en bloque',
    benefit: 'consolidar un repositorio de staging para entrenar el modelo predictivo',
    criteria: [
      'Migrar los registros históricos de OTs de mantenimiento preventivo y correctivo.',
      'Limpiar manualmente registros atípicos, duplicados y nulos de vehículos (VIN/placa).',
      'Asegurar la consistencia relacional entre la cabecera de la OT y los repuestos consumidos.'
    ],
    assignee: ACCOUNTS.MATIAS_GASTELU
  },
  {
    sprint: 1,
    sprintLabel: 'Sprint-1',
    epicRef: 'EPIC_ROLE_SECURITY',
    summary: 'Configuración de autenticación con perfiles y roles de usuario [RF-01]',
    role: 'Administrador del Sistema',
    action: 'restringir el acceso al sistema mediante el proveedor de identidad de Supabase Auth',
    benefit: 'garantizar el control de accesos lógico diferenciando las vistas de almacén y taller',
    criteria: [
      'Vincular la tabla transaccional usuario con la tabla auth.users de Supabase.',
      'Soportar la asignación de perfiles (Administrador, Jefe de Taller, Jefe de Almacén).',
      'Denegar peticiones en frontend y backend si el usuario no posee una sesión activa.'
    ],
    assignee: ACCOUNTS.ERICK_ESPINOZA
  },
  {
    sprint: 1,
    sprintLabel: 'Sprint-1',
    epicRef: 'EPIC_ROLE_SECURITY',
    summary: 'Implementación de cookies de sesión HttpOnly y rehidratación de estado [RF-02, RF-03]',
    role: 'Administrador del Sistema',
    action: 'emitir cookies de sesión HttpOnly y permitir la rehidratación automática tras refrescar la página',
    benefit: 'proteger los tokens JWT en el navegador sin exponerlos a ataques XSS',
    criteria: [
      'Emitir cookie HttpOnly al autenticar con POST /api/v1/auth/login.',
      'El frontend React debe rehidratar la sesión de forma transparente leyendo el token persistente.',
      'Implementar la destrucción de la sesión de manera segura con cookies expiradas (POST /api/v1/auth/logout).'
    ],
    assignee: ACCOUNTS.ERICK_ESPINOZA
  },

  // --- SPRINT 2 ---
  {
    sprint: 2,
    sprintLabel: 'Sprint-2',
    epicRef: 'EPIC_DB_STAGING',
    summary: 'Creación del pipeline de limpieza y extracción de datos históricos (clean_and_load.py) [RF-04, RNF-01]',
    role: 'Jefe de Taller',
    action: 'ejecutar un pipeline automatizado en Python para estandarizar archivos CSV provenientes de Oracle 18c XE',
    benefit: 'evitar el principio GIGO (Garbage In, Garbage Out) en el pipeline analítico',
    criteria: [
      'Remover automáticamente valores nulos y cadenas vacías en campos de fechas y kilometraje.',
      'Estandarizar formatos cronológicos y corregir discrepancias monetarias entre subtotales y totales.',
      'Generar los datasets limpios intermedios ot_cabecera_clean.csv y ot_producto_clean.csv.'
    ],
    assignee: ACCOUNTS.MATIAS_GASTELU
  },
  {
    sprint: 2,
    sprintLabel: 'Sprint-2',
    epicRef: 'EPIC_ML_MODEL',
    summary: 'Pipeline de consolidación analítica e ingeniería de características (Feature Engineering) [RF-08, RNF-02]',
    role: 'Jefe de Taller',
    action: 'consolidar la matriz analítica final mediante operaciones de Join y aplicar transformaciones de variables exógenas',
    benefit: 'alimentar de forma idónea el entrenamiento del modelo de ML con variables operativas de contexto',
    criteria: [
      'Realizar unión relacional usando como llave el número de orden de trabajo (N_OT) para generar ot_full_joined.csv.',
      'Aplicar codificación ordinal (Ordinal Encoding) a códigos de repuestos y tipos de OT.',
      'Ejecutar transformación logarítmica sobre la variable de kilometraje vehicular.'
    ],
    assignee: ACCOUNTS.MATIAS_GASTELU
  },
  {
    sprint: 2,
    sprintLabel: 'Sprint-2',
    epicRef: 'EPIC_ML_MODEL',
    summary: 'Entrenamiento y optimización de hiperparámetros del regresor XGBoost [RF-08, RNF-02]',
    role: 'MLOps Engineer',
    action: 'entrenar el algoritmo XGBoost Regressor (demand-forecast v3.0) con el histórico de órdenes de trabajo',
    benefit: 'obtener un motor predictivo que capture patrones de demanda intermitente con bajo error',
    criteria: [
      'Segmentar los datos en conjuntos de entrenamiento y prueba (80/20).',
      'Configurar términos de penalización (L1 y L2) para mitigar el sobreajuste (overfitting).',
      'Alcanzar en validación cruzada un wMAPE menor al 40% general y un MAPE menor al 30% en piezas de alta rotación.'
    ],
    assignee: ACCOUNTS.EDWIN_FLORES
  },
  {
    sprint: 2,
    sprintLabel: 'Sprint-2',
    epicRef: 'EPIC_ML_MODEL',
    summary: 'Serialización del modelo predictivo a formato binario (model.pkl) [RF-10, RNF-03]',
    role: 'MLOps Engineer',
    action: 'serializar el conocimiento matemático del modelo entrenado y exportarlo a model.pkl',
    benefit: 'montar y consumir el modelo en memoria RAM reduciendo latencias de inferencia de E/S',
    criteria: [
      'Exportar el modelo optimizado utilizando la librería pickle.',
      'Asegurar que el archivo binario pueda cargarse dinámicamente en el backend FastAPI.',
      'El modelo en RAM debe ser capaz de reconocer y predecir sobre al menos 600 SKUs de repuestos.'
    ],
    assignee: ACCOUNTS.EDWIN_FLORES
  },

  // --- SPRINT 3 ---
  {
    sprint: 3,
    sprintLabel: 'Sprint-3',
    epicRef: 'EPIC_ML_MODEL',
    summary: 'Configuración de arquitectura de backend FastAPI y despliegue continuo en Railway [RNF-01]',
    role: 'Administrador del Sistema',
    action: 'desplegar el servidor web de FastAPI containerizado en la plataforma Railway',
    benefit: 'operar de forma independiente y aislada del servidor legacy on-premise de bpA Motors',
    criteria: [
      'Definir el archivo Dockerfile para containerizar el backend.',
      'Configurar las variables de entorno de la base de datos Supabase en Railway.',
      'Verificar que el backend permanezca disponible (99.9% uptime) para consultas de lectura ante caídas del taller local.'
    ],
    assignee: ACCOUNTS.ERICK_ESPINOZA
  },
  {
    sprint: 3,
    sprintLabel: 'Sprint-3',
    epicRef: 'EPIC_ML_MODEL',
    summary: 'Endpoint de inferencia dinámica de predicciones por kilometraje [RF-08, RF-09]',
    role: 'Jefe de Taller',
    action: 'consumir el endpoint POST /api/v1/ml/predict enviando kilometraje, mes y SKU',
    benefit: 'obtener predicciones cuantitativas inmediatas de la demanda futura de repuestos',
    criteria: [
      'El endpoint debe procesar el vector de entrada y devolver la cantidad estimada demandada.',
      'Calcular y retornar el nivel de confianza de la predicción en tiempo real.',
      'Establecer validaciones que rechacen entradas fuera de rango (ej. mes 13 o kilometraje negativo) con código HTTP 422.'
    ],
    assignee: ACCOUNTS.MATIAS_GASTELU
  },
  {
    sprint: 3,
    sprintLabel: 'Sprint-3',
    epicRef: 'EPIC_ML_MODEL',
    summary: 'Endpoint de monitoreo y salud del modelo de Inteligencia Artificial [RF-10]',
    role: 'MLOps Engineer',
    action: 'exponer el endpoint GET /api/v1/ml/status para retornar las métricas del modelo cargado en RAM',
    benefit: 'conocer de manera automatizada el estado lógico y capacidad operativa del cerebro analítico',
    criteria: [
      'Retornar el estado del modelo (Online/Offline), la versión y métricas del bundle (wMAPE, MAE).',
      'Informar la cantidad exacta de SKUs únicos mapeados y reconocidos.',
      'Resolver la petición en menos de 50ms.'
    ],
    assignee: ACCOUNTS.EDWIN_FLORES
  },
  {
    sprint: 3,
    sprintLabel: 'Sprint-3',
    epicRef: 'EPIC_ML_MODEL',
    summary: 'Endpoint de reentrenamiento manual con compuerta de calidad de wMAPE [RF-11]',
    role: 'MLOps Engineer',
    action: 'ejecutar el reentrenamiento asíncrono del modelo mediante POST /api/v1/ml/retrain',
    benefit: 'actualizar el modelo con nuevos datos de OTs bloqueando despliegues con métricas deficientes',
    criteria: [
      'El endpoint debe recibir el token JWT y procesar los nuevos datos de Supabase.',
      'Implementar una compuerta de calidad que evalúe el wMAPE del nuevo entrenamiento.',
      'Bloquear y rechazar el nuevo modelo si el error wMAPE supera el umbral del 40%.'
    ],
    assignee: ACCOUNTS.EDWIN_FLORES
  },

  // --- SPRINT 4 ---
  {
    sprint: 4,
    sprintLabel: 'Sprint-4',
    epicRef: 'EPIC_UI_Dashboards',
    summary: 'Desarrollo del portal de inicio de sesión minimalista y seguridad por roles [RF-01, RF-02]',
    role: 'Jefe de Taller',
    action: 'iniciar sesión en la interfaz React y ser redirigido de acuerdo a mi rol de negocio',
    benefit: 'acceder de forma segura a mis respectivos paneles de taller, almacén o analítica',
    criteria: [
      'Interfaz minimalista dividida con imagen corporativa y panel de login en patrón F.',
      'Extraer el rol (Administrador, Jefe de Taller, Jefe de Almacén) tras validar credenciales.',
      'Permitir ocultar/mostrar contraseña y proveer recuperación segura.'
    ],
    assignee: ACCOUNTS.ALEJANDRO_ANDRADE
  },
  {
    sprint: 4,
    sprintLabel: 'Sprint-4',
    epicRef: 'EPIC_UI_Dashboards',
    summary: 'Dashboard ejecutivo e indicadores de salud operativa en tiempo real [RF-04, RF-05]',
    role: 'Jefe de Almacén',
    action: 'visualizar KPIs clave de inventario, OTs abiertas/cerradas y gráficos de consumo interactivos',
    benefit: 'evaluar el rendimiento logístico general y reaccionar ante niveles de stock bajos o críticos',
    criteria: [
      'Alimentar el panel mediante consultas concurrentes Promise.all sobre Supabase.',
      'Utilizar semáforos de stock (Bajo, Normal, Crítico, Exceso) y gráficos SVG con Recharts.',
      'La carga y renderizado inicial de gráficos e indicadores debe tomar menos de 1.5 segundos.'
    ],
    assignee: ACCOUNTS.ALEJANDRO_ANDRADE
  },
  {
    sprint: 4,
    sprintLabel: 'Sprint-4',
    epicRef: 'EPIC_UI_Dashboards',
    summary: 'Centro de comando SCM predictivo y generador de órdenes de compra [RF-12]',
    role: 'Jefe de Almacén',
    action: 'comparar stock actual vs demanda IA y generar automáticamente propuestas de órdenes de compra',
    benefit: 'automatizar el flujo de abastecimiento mitigando los riesgos de desabastecimiento o sobrestock',
    criteria: [
      'Calcular el déficit previsto por SKU cruzando stock live y demanda sugerida por XGBoost.',
      'Guardar el detalle de la OC aprobada en orden_compra_detalle con tipo_requerimiento_compra = "IA_PREDICTIVO".',
      'Generar un folio único de compra con el formato OC-IA-XXXX y alertar el éxito con Sonner.'
    ],
    assignee: ACCOUNTS.JUAN_SALVATIERRA
  },
  {
    sprint: 4,
    sprintLabel: 'Sprint-4',
    epicRef: 'EPIC_QUALITY_ASSURANCE',
    summary: 'Implementación de suite de 108 pruebas automatizadas de usabilidad y rendimiento [RNF-02, RNF-03]',
    role: 'MLOps Engineer',
    action: 'ejecutar la suite de pruebas unitarias, funcionales y de latencia con 100% de aprobación',
    benefit: 'garantizar la estabilidad, rapidez del sistema y el cumplimiento de las heurísticas de Nielsen',
    criteria: [
      'Ejecutar 33 pruebas en backend (FastAPI) y 75 pruebas en frontend (React/Vitest) mockeando base de datos.',
      'Verificar que la latencia media de inferencia del modelo en RAM sea inferior a 12 ms.',
      'Lograr una cobertura de código en el núcleo predictivo del backend de al menos 93%.'
    ],
    assignee: ACCOUNTS.EDWIN_FLORES
  }
];

// Helper to format description for User Story
function formatDescription(role, action, benefit, criteria, sprintNum) {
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
          { type: 'text', text: `Sprint de Planificación: `, marks: [{ type: 'strong' }] },
          { type: 'text', text: `Sprint ${sprintNum}` }
        ]
      },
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
  console.log('🚀 Iniciando creación de Épicas y 16 Historias de Usuario reestructuradas...');
  const epicMap = {};

  console.log('\n🏗️ Fase 1: Creando Épicas...');
  for (const epic of epicsDefinition) {
    console.log(`\n🔹 Creando Épica: ${epic.summary}`);
    try {
      const fields = {
        project: { key: projectKey },
        summary: epic.summary,
        description: formatEpicDescription(epic.description),
        issuetype: { id: EPIC_TYPE_ID }
      };
      
      const result = await createIssue(fields);
      console.log(`   ✅ Épica creada! Key: ${result.key}`);
      epicMap[epic.ref] = result.key;
    } catch (error) {
      console.error(`   ❌ Error creando épica:`, error.message);
      process.exit(1);
    }
  }

  console.log('\n🏗️ Fase 2: Creando Historias de Usuario...');
  for (const us of userStoriesDefinition) {
    console.log(`\n🔹 Creando US: ${us.summary} [Sprint ${us.sprint}]`);
    const parentEpicKey = epicMap[us.epicRef];
    if (!parentEpicKey) {
      console.warn(`   ⚠️ Épica padre (${us.epicRef}) no fue creada, se creará sin relación.`);
    }

    try {
      const fields = {
        project: { key: projectKey },
        summary: us.summary,
        description: formatDescription(us.role, us.action, us.benefit, us.criteria, us.sprint),
        issuetype: { id: STORY_TYPE_ID },
        assignee: { accountId: us.assignee },
        labels: [us.sprintLabel]
      };

      if (parentEpicKey) {
        fields.parent = { key: parentEpicKey };
      }

      const result = await createIssue(fields);
      console.log(`   ✅ US creada! Key: ${result.key} (Asignada a ${us.assignee})`);
    } catch (error) {
      console.error(`   ❌ Error creando historia de usuario:`, error.message);
    }
  }

  console.log('\n🎉 ¡PROCESO DE REESTRUCTURACIÓN FINALIZADO CON ÉXITO!');
}

run();
