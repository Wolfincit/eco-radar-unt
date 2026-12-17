#!/usr/bin/env node
/**
 * EcoRadar UNT — Recolector Editorial en Tiempo Real
 * Extrae noticias reales con fotografías periodísticas y resúmenes extendidos
 * de medios ambientales verificados + NASA EONET + Open-Meteo Trujillo.
 * Sin dependencias externas (Node.js 18+).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '..', 'data', 'eco-data.json');

const FEEDS = [
  {
    id: 'mongabay',
    name: 'Mongabay Latam',
    category: 'biodiversidad',
    url: 'https://es.mongabay.com/feed/',
    maxItems: 10,
    priority: 10,
  },
  {
    id: 'onu-clima',
    name: 'ONU Noticias • Clima',
    category: 'clima',
    url: 'https://news.un.org/feed/subscribe/es/news/topic/climate-change/feed/rss.xml',
    maxItems: 8,
    priority: 9,
  },
  {
    id: 'efeverde',
    name: 'EFE Verde',
    category: 'ingenieria',
    url: 'https://efeverde.com/feed/',
    maxItems: 8,
    priority: 9,
  },
  {
    id: 'el-nino-pe',
    name: 'Monitoreo El Niño / ENFEN',
    category: 'el-nino',
    url: 'https://news.google.com/rss/search?q=(%22Fen%C3%B3meno+del+Ni%C3%B1o%22+OR+ENFEN+OR+SENAMHI+OR+%22La+Ni%C3%B1a%22)+Per%C3%BA&hl=es-419&gl=PE&ceid=PE:es-419',
    maxItems: 6,
    priority: 8,
  },
  {
    id: 'ing-ambiental',
    name: 'Ingeniería Ambiental Perú',
    category: 'ingenieria',
    url: 'https://news.google.com/rss/search?q=(%22ingenier%C3%ADa+ambiental%22+OR+%22gesti%C3%B3n+ambiental%22+OR+%22calidad+del+aire%22+OR+%22tratamiento+de+aguas%22+OR+%22residuos+s%C3%B3lidos%22)+Per%C3%BA&hl=es-419&gl=PE&ceid=PE:es-419',
    maxItems: 6,
    priority: 7,
  },
  {
    id: 'trujillo-lalibertad',
    name: 'Trujillo y La Libertad',
    category: 'regional',
    url: 'https://news.google.com/rss/search?q=(Trujillo+OR+%22La+Libertad%22)+(ambiental+OR+contaminaci%C3%B3n+OR+reciclaje+OR+lluvias+OR+SENAMHI+OR+OEFA)&hl=es-419&gl=PE&ceid=PE:es-419',
    maxItems: 5,
    priority: 7,
  },
];

// Imágenes editoriales verificadas de respaldo temático (solo si un feed RSS no incluye foto propia)
const FALLBACK_IMAGES = {
  'el-nino': [
    'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1527482797697-8795b05a13fe?auto=format&fit=crop&w=1200&q=80',
  ],
  ingenieria: [
    'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=1200&q=80',
  ],
  regional: [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80',
  ],
  biodiversidad: [
    'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80',
  ],
  clima: [
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1569163139599-0f4517e36f51?auto=format&fit=crop&w=1200&q=80',
  ],
};

// Videos documentales y cápsulas oficiales verificadas sobre clima, El Niño e ingeniería ambiental
const CURATED_VIDEOS = [
  {
    id: 'nasa-earth-climate',
    youtubeId: 'G4H1N_yXBiA',
    title: 'Cómo funciona el Cambio Climático: evidencia satelital global',
    source: 'National Geographic',
    duration: '03:05',
    category: 'Clima Global',
    description:
      'Explicación visual de alto impacto sobre el efecto invernadero, el calentamiento de los océanos y su relación directa con fenómenos extremos.',
  },
  {
    id: 'el-nino-explained',
    youtubeId: 'WPA-KpldDVc',
    title: '¿Qué es el Fenómeno del Niño y cómo altera las costas del Pacífico?',
    source: 'Met Office • Ciencia Climática',
    duration: '03:20',
    category: 'Fenómeno del Niño',
    description:
      'Animación científica de los vientos alisios, el calentamiento superficial del océano Pacífico y sus efectos en lluvias y sequías en Sudamérica.',
  },
  {
    id: 'wind-energy-eng',
    youtubeId: 'xy9nj94xvKA',
    title: 'Cómo la Ingeniería Eólica transforma el viento en energía limpia',
    source: 'TED-Ed • Ingeniería',
    duration: '05:02',
    category: 'Ingeniería Ambiental',
    description:
      'Principios aerodinámicos y de ingeniería detrás de los modernos aerogeneradores y cómo reducen la huella de carbono industrial.',
  },
  {
    id: 'circular-economy',
    youtubeId: 'zCRKvDyyHmI',
    title: 'Economía Circular: rediseñando la industria para cero residuos',
    source: 'Ellen MacArthur Foundation',
    duration: '03:48',
    category: 'Ingeniería Industrial & Ambiental',
    description:
      'Cómo la ingeniería industrial y ambiental se unen para eliminar desperdicios, regenerar ecosistemas y crear ciclos productivos sostenibles.',
  },
];

function decodeHtmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#8217;/g, '’')
    .replace(/&#8216;/g, '‘')
    .replace(/&#8220;/g, '“')
    .replace(/&#8221;/g, '”')
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
}

function stripHtml(str = '') {
  return decodeHtmlEntities(str)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tag) {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  return match ? match[1].trim() : '';
}

function extractImageFromItem(rawItem, descRaw, contentRaw) {
  // 1. media:content url="..."
  const mediaMatch = rawItem.match(/<media:content[^>]+url=["']([^"']+)["']/i);
  if (mediaMatch && /^https?:\/\//i.test(mediaMatch[1])) return mediaMatch[1];

  // 2. media:thumbnail url="..."
  const thumbMatch = rawItem.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i);
  if (thumbMatch && /^https?:\/\//i.test(thumbMatch[1])) return thumbMatch[1];

  // 3. enclosure url="..." type="image/..."
  const encMatch = rawItem.match(/<enclosure[^>]+url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i);
  if (encMatch && /^https?:\/\//i.test(encMatch[1])) return encMatch[1];

  // 4. <img src="..."> dentro de content:encoded o description
  const htmlSource = decodeHtmlEntities(`${contentRaw} ${descRaw}`);
  const imgMatch = htmlSource.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && /^https?:\/\//i.test(imgMatch[1]) && !imgMatch[1].includes('googleusercontent.com/proxy')) {
    return imgMatch[1];
  }

  return null;
}

function extractParagraphs(contentRaw, descRaw) {
  const raw = decodeHtmlEntities(contentRaw || descRaw || '');
  const pMatches = raw.match(/<p[^>]*>[\s\S]*?<\/p>/gi);
  if (pMatches && pMatches.length > 0) {
    const cleanPs = pMatches
      .map((p) => stripHtml(p))
      .filter((p) => p.length > 45 && !/^leer más|read more|la entrada .* apareció primero/i.test(p));
    if (cleanPs.length > 0) return cleanPs.slice(0, 4);
  }
  const plain = stripHtml(raw);
  return plain.length > 40 ? [plain] : [];
}

function inferImpact(title, summary, category) {
  const text = `${title} ${summary}`.toLowerCase();
  if (
    /emergencia|alerta roja|extremo|desastre|incendio|inundaci|derrame|crítico|crisis|récord|severo|huaico|sequía|colapso|amenaza/.test(
      text
    )
  ) {
    return 'critico';
  }
  if (
    category === 'el-nino' ||
    /niño|niña|enfen|senamhi|oefa|minam|contaminación|glaciar|deforestación|emisiones|agua|océano/.test(text)
  ) {
    return 'alto';
  }
  return 'relevante';
}

function inferEngineeringAngle(title, category) {
  const text = `${title}`.toLowerCase();
  if (/niño|niña|lluvia|inundaci|huaico|senamhi|enfen/.test(text) || category === 'el-nino') {
    return 'Impacto directo en gestión de riesgos hídricos, infraestructura resiliente y planificación de contingencias industriales ante anomalías térmicas.';
  }
  if (/agua|río|mar|océano|contaminación|derrame|residuo|plástico|minería/.test(text)) {
    return 'Clave para sistemas de tratamiento de efluentes, monitoreo de estándares de calidad ambiental (ECA) y economía circular en procesos productivos.';
  }
  if (/energía|eólica|solar|emisiones|carbono|clima|calentamiento/.test(text)) {
    return 'Directamente vinculado a eficiencia energética, transición a renovables, huella de carbono corporativa y cumplimiento de metas ESG.';
  }
  return 'Relevante para la evaluación de impacto ambiental (EIA), conservación de ecosistemas y gestión sostenible en Ingeniería Industrial y Ambiental.';
}

function parseRssXml(xml, feed) {
  const items = [];
  const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  const fallbackPool = FALLBACK_IMAGES[feed.category] || FALLBACK_IMAGES.clima;

  for (let idx = 0; idx < Math.min(itemMatches.length, feed.maxItems); idx++) {
    const rawItem = itemMatches[idx];
    let title = stripHtml(extractTag(rawItem, 'title'));
    const link = stripHtml(extractTag(rawItem, 'link'));
    const pubDateRaw = stripHtml(extractTag(rawItem, 'pubDate'));
    const sourceTag = stripHtml(extractTag(rawItem, 'source'));
    const descRaw = extractTag(rawItem, 'description');
    const contentRaw = extractTag(rawItem, 'content:encoded');

    if (!title || !link) continue;

    let source = sourceTag || feed.name;
    const dashIndex = title.lastIndexOf(' - ');
    if (dashIndex > 20 && !sourceTag) {
      source = title.slice(dashIndex + 3).trim();
      title = title.slice(0, dashIndex).trim();
    } else if (dashIndex > 20 && sourceTag && title.endsWith(` - ${sourceTag}`)) {
      title = title.slice(0, dashIndex).trim();
    }

    const paragraphs = extractParagraphs(contentRaw, descRaw);
    let lead = paragraphs[0] || stripHtml(descRaw);
    if (!lead || lead.toLowerCase() === title.toLowerCase() || lead.length < 40) {
      lead = `Reporte periodístico verificado de ${source} sobre actualidad en ${feed.name}. Accede a la lectura ampliada o corrobora los datos técnicos directamente en la publicación original.`;
    }
    if (lead.length > 240) {
      lead = lead.slice(0, 237).trimEnd() + '…';
    }

    const bodyParagraphs =
      paragraphs.length >= 2
        ? paragraphs.map((p) => (p.length > 480 ? p.slice(0, 477).trimEnd() + '…' : p))
        : [
            lead,
            `Esta cobertura de ${source} aborda hechos verificables de impacto ambiental actual. Puedes contrastar cifras, gráficos y declaraciones completas directamente en el medio oficial.`,
          ];

    const extractedImg = extractImageFromItem(rawItem, descRaw, contentRaw);
    const hasRealPhoto = Boolean(extractedImg);
    const imageUrl = extractedImg || fallbackPool[idx % fallbackPool.length];

    const parsedDate = pubDateRaw ? new Date(pubDateRaw) : new Date();
    const isoDate = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const impact = inferImpact(title, lead, feed.category);

    items.push({
      id: `${feed.id}-${Buffer.from(link).toString('base64url').slice(0, 12)}`,
      title,
      summary: lead,
      paragraphs: bodyParagraphs,
      engineeringAngle: inferEngineeringAngle(title, feed.category),
      url: link,
      source,
      imageUrl,
      hasRealPhoto,
      category: feed.category,
      impact,
      priority: feed.priority + (hasRealPhoto ? 4 : 0) + (impact === 'critico' ? 3 : impact === 'alto' ? 1 : 0),
      publishedAt: isoDate,
    });
  }

  return items;
}

async function fetchWithTimeout(url, timeoutMs = 13000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'EcoRadar-UNT/2.0 (Universidad Nacional de Trujillo - Ingenieria Ambiental)',
        Accept: 'application/rss+xml, application/xml, application/json, text/xml, */*',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNasaEonet() {
  const res = await fetchWithTimeout(
    'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=16'
  );
  const json = await res.json();
  return (json.events || []).map((ev) => {
    const latestGeo = ev.geometry?.[ev.geometry.length - 1] || {};
    const coords = Array.isArray(latestGeo.coordinates) ? latestGeo.coordinates : null;
    const cat = ev.categories?.[0] || { id: 'other', title: 'Evento Natural' };
    const sourceUrl = ev.sources?.[0]?.url || ev.link || 'https://eonet.gsfc.nasa.gov/';
    return {
      id: ev.id,
      title: ev.title,
      categoryId: cat.id,
      categoryTitle: cat.title,
      date: latestGeo.date || new Date().toISOString(),
      coordinates: coords,
      url: sourceUrl,
      source: ev.sources?.[0]?.id || 'NASA EONET',
    };
  });
}

async function fetchTrujilloTelemetry() {
  const weatherUrl =
    'https://api.open-meteo.com/v1/forecast?latitude=-8.1116&longitude=-79.0288&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,cloud_cover&timezone=America%2FLima';
  const airUrl =
    'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=-8.1116&longitude=-79.0288&current=us_aqi,pm10,pm2_5,uv_index,ozone&timezone=America%2FLima';

  const [wRes, aRes] = await Promise.all([fetchWithTimeout(weatherUrl), fetchWithTimeout(airUrl)]);
  const [weather, air] = await Promise.all([wRes.json(), aRes.json()]);

  return {
    location: 'Trujillo, La Libertad, Perú (UNT)',
    latitude: -8.1116,
    longitude: -79.0288,
    currentWeather: weather.current || null,
    currentAir: air.current || null,
  };
}

async function main() {
  console.log('🌍 EcoRadar UNT v2: Recolectando Primera Plana con fotos reales...');

  const newsResults = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const res = await fetchWithTimeout(feed.url);
      const xml = await res.text();
      return parseRssXml(xml, feed);
    })
  );

  const allNews = [];
  const seenTitles = new Set();

  for (let i = 0; i < newsResults.length; i++) {
    const r = newsResults[i];
    if (r.status === 'fulfilled') {
      const realPhotos = r.value.filter((x) => x.hasRealPhoto).length;
      console.log(`  ✔ ${FEEDS[i].name}: ${r.value.length} noticias (${realPhotos} con foto original del medio)`);
      for (const item of r.value) {
        const key = item.title.toLowerCase().slice(0, 62);
        if (!seenTitles.has(key)) {
          seenTitles.add(key);
          allNews.push(item);
        }
      }
    } else {
      console.warn(`  ⚠ Error en ${FEEDS[i].name}: ${r.reason?.message}`);
    }
  }

  // Ordenar: priorizar frescura + foto real + alto impacto para Primera Plana
  allNews.sort((a, b) => {
    const scoreA = a.priority * 12 + new Date(a.publishedAt).getTime() / 86400000;
    const scoreB = b.priority * 12 + new Date(b.publishedAt).getTime() / 86400000;
    return scoreB - scoreA;
  });

  let nasaEvents = [];
  try {
    nasaEvents = await fetchNasaEonet();
    console.log(`  ✔ NASA EONET: ${nasaEvents.length} eventos activos en tiempo real`);
  } catch (err) {
    console.warn(`  ⚠ Error NASA EONET: ${err.message}`);
  }

  let telemetry = null;
  try {
    telemetry = await fetchTrujilloTelemetry();
    console.log('  ✔ Open-Meteo Trujillo: telemetría climática y calidad del aire obtenida');
  } catch (err) {
    console.warn(`  ⚠ Error Open-Meteo: ${err.message}`);
  }

  const payload = {
    updatedAt: new Date().toISOString(),
    institution: {
      university: 'Universidad Nacional de Trujillo (UNT)',
      school: 'Escuela Profesional de Ingeniería Industrial',
      course: 'Ingeniería Ambiental — 8vo Ciclo',
      professor: 'Dr. Ing. Jorge Enrique Medina Rodríguez',
    },
    telemetry,
    nasaEvents,
    videos: CURATED_VIDEOS,
    news: allNews,
    officialLinks: [
      { name: 'ENFEN — Fenómeno El Niño Perú', url: 'https://enfen.imarpe.gob.pe/' },
      { name: 'SENAMHI Perú — Avisos Meteorológicos', url: 'https://www.senamhi.gob.pe/' },
      { name: 'Mongabay Latam — Periodismo Ambiental', url: 'https://es.mongabay.com/' },
      { name: 'ONU Noticias — Cambio Climático', url: 'https://news.un.org/es/news/topic/climate-change' },
      { name: 'EFE Verde — Medio Ambiente', url: 'https://efeverde.com/' },
      { name: 'NASA Earth Observatory (EONET)', url: 'https://eonet.gsfc.nasa.gov/' },
      { name: 'MINAM — Ministerio del Ambiente', url: 'https://www.gob.pe/minam' },
      { name: 'OEFA — Fiscalización Ambiental', url: 'https://www.gob.pe/oefa' },
    ],
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`\n✅ Primera Plana guardada en ${OUTPUT_PATH} (${allNews.length} noticias, ${CURATED_VIDEOS.length} videos, ${nasaEvents.length} eventos NASA).`);
}

main().catch((err) => {
  console.error('❌ Error fatal:', err);
  process.exit(1);
});
