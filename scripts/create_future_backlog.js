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

const EDWIN_ACCOUNT_ID = '615b12b4289a54006a07b729';

// 1. Definition of Future Epic
const futureEpic = {
  ref: 'EPIC_FUTURE_INNOVATION',
  summary: 'Innovación y Expansión Predictiva SCM (Futuras Funcionalidades)',
  description: 'Planificación de nuevas funcionalidades para la optimización analítica avanzada de la cadena de suministro, integraciones de sistemas en tiempo real y explicabilidad de modelos de IA.'
};

// 2. Definition of 6 Future User Stories
const futureUserStories = [
  {
    summary: 'Automatización en Tiempo Real del Pipeline ETL mediante Webhooks del ERP [RF-13]',
    role: 'Jefe de Almacén',
    action: 'que los datos de nuevas órdenes de trabajo cerradas en el ERP local se envíen automáticamente a Supabase mediante Webhooks',
    benefit: 'mantener el Stock Live y las predicciones actualizadas al instante sin cargas manuales ni intervenciones humanas',
    criteria: [
      'Configurar endpoints REST seguros en FastAPI para escuchar eventos de OTs del ERP.',
      'Disparar el flujo de limpieza y carga automáticamente tras recibir un payload válido.',
      'Sincronizar el inventario en tiempo real en la UI del frontend usando canales de Supabase Realtime.'
    ]
  },
  {
    summary: 'Incorporación de Algoritmo de Deep Learning Temporal (LSTM/Prophet) como Modelo Secundario [RF-14]',
    role: 'MLOps Engineer',
    action: 'contar con un modelo de aprendizaje profundo temporal (LSTM o Prophet) corriendo en paralelo al XGBoost',
    benefit: 'comparar y complementar predicciones en SKUs de alta rotación con estacionalidad marcada a largo plazo',
    criteria: [
      'Entrenar un modelo LSTM/Prophet en el pipeline de ML utilizando la misma matriz histórica.',
      'Visualizar la predicción de ambos modelos en un gráfico de líneas comparativo en el dashboard.',
      'Permitir que el Administrador cambie el modelo analítico primario mediante un toggle en el Centro de Comando.'
    ]
  },
  {
    summary: 'Explicabilidad del Modelo Analítico mediante Valores SHAP en la UI [RF-15]',
    role: 'Gerente de Supply Chain',
    action: 'visualizar los factores y la importancia de variables que determinaron la predicción de demanda de un repuesto',
    benefit: 'comprender de forma clara y auditable las razones analíticas detrás de las propuestas automáticas de órdenes de compra',
    criteria: [
      'Calcular la explicabilidad de características (valores SHAP) en cada inferencia del backend.',
      'Renderizar un gráfico de barras interactivo de peso de variables en la tarjeta de predicción puntual.',
      'Generar un texto explicativo descriptivo basado en las tres principales variables incidentes.'
    ]
  },
  {
    summary: 'Motor de Alertas Preventivas de Desabastecimiento mediante Tasa de Consumo Diario [RF-16]',
    role: 'Jefe de Almacén',
    action: 'recibir notificaciones automatizadas cuando la proyección analítica estime que el stock actual se agotará antes del Lead Time del proveedor',
    benefit: 'adelantar los pedidos críticos, optimizar capital de trabajo y evitar la paralización del taller por repuestos faltantes',
    criteria: [
      'Calcular los días de cobertura dinámicos cruzando stock actual con tasa de consumo real y proyectada.',
      'Disparar una alerta visual en rojo en el dashboard si los días de cobertura son menores al Lead Time promedio del SKU.',
      'Enviar un correo electrónico de alerta diaria consolidado al Jefe de Almacén con los repuestos críticos.'
    ]
  },
  {
    summary: 'Módulo de Optimización de Lead Time y Calificación de Proveedores [RF-17]',
    role: 'Jefe de Almacén',
    action: 'registrar los tiempos reales de entrega de pedidos y contrastarlos con las promesas de entrega de los proveedores',
    benefit: 'evaluar el nivel de servicio, afinar los tiempos estimados de reposición (Lead Time) y calificar a los proveedores de bpA Motors',
    criteria: [
      'Añadir campos fecha_prometida y fecha_recepcion en el flujo transaccional de orden_compra_detalle.',
      'Calcular las métricas de desviación temporal (Lead Time Variance) por proveedor.',
      'Renderizar un reporte analítico de desempeño y ranking de proveedores en la sección de Analytics.'
    ]
  },
  {
    summary: 'Panel de Gestión Multi-Sede y Transferencia de Inventario Inteligente [RF-18]',
    role: 'Gerente de bpA Motors',
    action: 'visualizar la demanda predictiva consolidada de múltiples locales de taller y balancear inventarios inter-almacén',
    benefit: 'reabastecer locales con quiebres inminentes utilizando el sobrestock de otras sedes antes de recurrir a la compra externa',
    criteria: [
      'Adaptar las entidades stock y orden_trabajo para soportar múltiples códigos de sede.',
      'Implementar un algoritmo de balanceo que cruce déficit de Sede A con excedente predictivo de Sede B.',
      'Proveer una interfaz de transferencia interna para autorizar y registrar despachos inter-almacén.'
    ]
  }
];


// Helper to format description for User Story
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
          { type: 'text', text: `Sprint de Planificación: `, marks: [{ type: 'strong' }] },
          { type: 'text', text: `Future-Backlog (Roadmap de Innovación)` }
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
  console.log('🚀 Iniciando creación de Épica de Innovación y 6 Historias de Usuario Futuras...');

  console.log('\n🏗️ Fase 1: Asignando Épica de Innovación...');
  let epicKey = 'AUT-40';
  console.log(`   ℹ️ Reusando Épica existente Key: ${epicKey}`);


  console.log('\n🏗️ Fase 2: Creando Historias de Usuario Futuras...');
  for (const us of futureUserStories) {
    console.log(`\n🔹 Creando US Futura: ${us.summary}`);
    try {
      const fields = {
        project: { key: projectKey },
        summary: us.summary,
        description: formatDescription(us.role, us.action, us.benefit, us.criteria),
        issuetype: { id: STORY_TYPE_ID },
        assignee: { accountId: EDWIN_ACCOUNT_ID },
        parent: { key: epicKey },
        labels: ['Future-Backlog', 'Roadmap']
      };

      const result = await createIssue(fields);
      console.log(`   ✅ US Futura creada! Key: ${result.key} (Asignada a Edwin Flores Sanchez)`);
    } catch (error) {
      console.error(`   ❌ Error creando historia de usuario futura:`, error.message);
    }
  }

  console.log('\n🎉 ¡PROCESO DE CARGA DE ROADMAP FUTURO COMPLETADO CON ÉXITO!');
}

run();
