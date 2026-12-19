/**
 * Generación del informe PDF en el propio navegador (jsPDF). No se envía nada a ningún servidor.
 * Todo se dibuja con primitivas vectoriales, por lo que el radar y las barras se ven nítidos al imprimir.
 */
import { jsPDF } from 'jspdf'
import { DIMENSIONS } from '../data/dimensions'
import { DIMENSION_ORDER } from '../data/questions'
import { buildProfile, levelFor } from './scoring'
import { buildPlan, growthIntro, strengthsIntro } from './plan'
import { formatDate } from './format'
import type { Assessment, DimensionId, Scores } from './types'

type RGB = [number, number, number]
const C = {
  navy: [16, 27, 56] as RGB,
  navy2: [27, 43, 86] as RGB,
  accent: [43, 95, 217] as RGB,
  s1: [37, 125, 224] as RGB,
  s2: [244, 114, 48] as RGB,
  ink: [15, 23, 40] as RGB,
  ink2: [72, 84, 104] as RGB,
  ink3: [105, 115, 134] as RGB,
  line: [226, 229, 235] as RGB,
  track: [236, 238, 242] as RGB,
  soft: [245, 247, 251] as RGB,
  white: [255, 255, 255] as RGB,
}

const SHORT: Record<DimensionId, string> = {
  disciplina: 'Disciplina',
  constancia: 'Constancia',
  inteligenciaEmocional: 'Int. emocional',
  sociabilidad: 'Sociabilidad',
  confianza: 'Confianza',
  ambicion: 'Ambición',
  creatividad: 'Creatividad',
  resiliencia: 'Resiliencia',
  organizacion: 'Organización',
  apertura: 'Apertura',
}

/** Sustituye caracteres que las fuentes estándar PDF (WinAnsi) no pueden representar. */
const clean = (s: string) =>
  s
    .replace(/[\u2212\u2010\u2011]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2194/g, '<->')
    .replace(/[\u2264]/g, '<=')
    .replace(/[\u2265]/g, '>=')

const PAGE_W = 210
const PAGE_H = 297
const M = 18 // margen
const CONTENT_W = PAGE_W - M * 2
const TOP = 26
const BOTTOM = PAGE_H - 20

export async function generatePdf(assessment: Assessment, userName: string): Promise<Blob> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const { scores } = assessment
  const profile = buildProfile(scores)
  const plan = buildPlan(scores)
  const date = formatDate(assessment.completedAt)
  const name = userName.trim()

  doc.setProperties({
    title: `Informe Personalidad 360${name ? ` - ${name}` : ''} - ${date}`,
    subject: 'Informe orientativo de autoconocimiento',
    creator: 'Personalidad 360',
    keywords: 'autoconocimiento, personalidad, desarrollo personal',
  })

  let y = TOP

  // ---------- utilidades ----------
  const color = (c: RGB) => doc.setTextColor(c[0], c[1], c[2])
  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2])
  const stroke = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2])
  const font = (size: number, style: 'normal' | 'bold' = 'normal') => {
    doc.setFont('helvetica', style)
    doc.setFontSize(size)
  }
  const lh = (size: number, factor = 1.45) => (size * 0.3528 * factor)

  const newPage = () => {
    doc.addPage()
    y = TOP
  }
  const ensure = (h: number) => {
    if (y + h > BOTTOM) newPage()
  }

  /** Escribe un párrafo con ajuste de línea; devuelve la altura usada. */
  const para = (text: string, opts: { x?: number; w?: number; size?: number; style?: 'normal' | 'bold'; c?: RGB; factor?: number; dry?: boolean } = {}) => {
    const { x = M, w = CONTENT_W, size = 10, style = 'normal', c = C.ink2, factor = 1.45, dry = false } = opts
    font(size, style)
    const lines = doc.splitTextToSize(clean(text), w) as string[]
    const h = lines.length * lh(size, factor)
    if (dry) return h
    color(c)
    lines.forEach((ln, i) => doc.text(ln, x, y + lh(size, factor) * i + size * 0.3528 * 0.8))
    return h
  }
  const flow = (text: string, opts: Parameters<typeof para>[1] = {}) => {
    const h = para(text, { ...opts, dry: true })
    ensure(h)
    para(text, opts)
    y += h
  }

  const sectionTitle = (eyebrow: string, title: string) => {
    ensure(24)
    font(8, 'bold')
    color(C.accent)
    doc.text(eyebrow.toUpperCase(), M, y + 3, { charSpace: 0.6 })
    y += 6
    font(17, 'bold')
    color(C.ink)
    doc.text(clean(title), M, y + 6)
    y += 10
    stroke(C.line)
    doc.setLineWidth(0.3)
    doc.line(M, y, PAGE_W - M, y)
    y += 6
  }

  const bar = (x: number, by: number, w: number, score: number, c: RGB = C.s1, h = 2.2) => {
    fill(C.track)
    doc.roundedRect(x, by, w, h, h / 2, h / 2, 'F')
    if (score > 0) {
      fill(c)
      doc.roundedRect(x, by, Math.max(h, (w * score) / 100), h, h / 2, h / 2, 'F')
    }
  }

  const bullet = (text: string, opts: { x?: number; w?: number; c?: RGB; dot?: RGB; size?: number } = {}) => {
    const { x = M, w = CONTENT_W, c = C.ink2, dot = C.accent, size = 9.5 } = opts
    const h = para(text, { x: x + 4, w: w - 4, size, dry: true })
    ensure(h + 1)
    fill(dot)
    doc.circle(x + 1, y + 1.9, 0.7, 'F')
    para(text, { x: x + 4, w: w - 4, size, c })
    y += h + 1.2
  }

  const radar = (cx: number, cy: number, r: number, s: Scores, o: { grid: RGB; label: RGB; line: RGB; fillOpacity: number; labels: boolean; labelSize?: number; scale?: boolean }) => {
    const n = DIMENSION_ORDER.length
    const pt = (i: number, k: number): [number, number] => {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2
      return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]
    }
    const polygon = (k: (i: number) => number, style: 'S' | 'F' | 'FD') => {
      const pts = Array.from({ length: n }, (_, i) => pt(i, k(i)))
      const segs = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]])
      doc.lines(segs, pts[0][0], pts[0][1], [1, 1], style, true)
    }
    doc.setLineWidth(0.2)
    stroke(o.grid)
    ;[0.25, 0.5, 0.75, 1].forEach((k) => polygon(() => k, 'S'))
    for (let i = 0; i < n; i++) {
      const [x, yy] = pt(i, 1)
      doc.line(cx, cy, x, yy)
    }
    // relleno translúcido
    doc.saveGraphicsState()
    doc.setGState(doc.GState({ opacity: o.fillOpacity }))
    fill(o.line)
    polygon((i) => s[DIMENSION_ORDER[i]] / 100, 'F')
    doc.restoreGraphicsState()
    doc.setLineWidth(0.6)
    stroke(o.line)
    polygon((i) => Math.max(0.001, s[DIMENSION_ORDER[i]] / 100), 'S')
    for (let i = 0; i < n; i++) {
      const [x, yy] = pt(i, s[DIMENSION_ORDER[i]] / 100)
      fill(o.line)
      doc.setLineWidth(0.5)
      stroke(C.white)
      doc.circle(x, yy, 0.95, 'FD')
    }
    if (o.labels) {
      font(o.labelSize ?? 7.5)
      color(o.label)
      for (let i = 0; i < n; i++) {
        const [x, yy] = pt(i, 1.13)
        const align = Math.abs(x - cx) < 2 ? 'center' : x > cx ? 'left' : 'right'
        doc.text(clean(SHORT[DIMENSION_ORDER[i]]), x, yy + 1.2, { align })
      }
    }
    if (o.scale !== false) {
      font(6)
      color(C.ink3)
      ;[25, 50, 75, 100].forEach((v) => doc.text(String(v), cx + 1, cy - (r * v) / 100 + 2.2))
    }
  }

  // =====================================================================
  // PORTADA
  // =====================================================================
  fill(C.navy)
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F')
  // banda decorativa
  fill(C.navy2)
  doc.rect(0, PAGE_H - 70, PAGE_W, 70, 'F')

  // marca
  fill(C.accent)
  doc.roundedRect(M, 22, 10, 10, 2.5, 2.5, 'F')
  stroke(C.white)
  doc.setLineWidth(0.5)
  doc.circle(M + 5, 27, 2.9, 'S')
  fill(C.white)
  doc.circle(M + 5, 27, 0.8, 'F')
  font(10, 'bold')
  color(C.white)
  doc.text('PERSONALIDAD 360', M + 14, 28.6, { charSpace: 0.8 })

  font(9)
  color([170, 186, 220])
  doc.text('INFORME DE AUTOCONOCIMIENTO', M, 62, { charSpace: 0.8 })
  font(32, 'bold')
  color(C.white)
  doc.text('Informe de', M, 77)
  doc.text('resultados', M, 90)
  font(13)
  color([205, 214, 235])
  doc.text(clean(name ? `Preparado para ${name}` : 'Perfil personal de diez dimensiones'), M, 103)

  // radar real en portada
  radar(PAGE_W / 2 + 22, 160, 42, scores, { grid: [58, 76, 120], label: [190, 202, 228], line: [120, 170, 255], fillOpacity: 0.22, labels: true, labelSize: 7.5, scale: false })

  font(8)
  color([150, 166, 200])
  doc.text('FECHA DE EVALUACIÓN', M, PAGE_H - 52, { charSpace: 0.6 })
  doc.text('PERFIL', M + 62, PAGE_H - 52, { charSpace: 0.6 })
  font(12, 'bold')
  color(C.white)
  doc.text(clean(date), M, PAGE_H - 45)
  doc.text(clean(profile.title), M + 62, PAGE_H - 45, { maxWidth: CONTENT_W - 62 })

  font(7.5)
  color([150, 166, 200])
  const coverNote = doc.splitTextToSize(
    clean('Herramienta orientativa de autoconocimiento. No es una prueba clínica ni un diagnóstico psicológico. Generado localmente en tu dispositivo: ningún dato se ha enviado a servidores externos.'),
    CONTENT_W,
  ) as string[]
  doc.text(coverNote, M, PAGE_H - 22)

  // =====================================================================
  // RESUMEN
  // =====================================================================
  newPage()
  sectionTitle('Resumen', profile.title)
  flow(profile.description, { size: 10.5, c: C.ink2, factor: 1.5 })
  y += 4
  font(10, 'bold')
  color(C.ink)
  doc.text('Principales tendencias', M, y + 3)
  y += 7
  profile.trends.forEach((t) => bullet(t))
  y += 4

  // dos columnas: más desarrolladas / podrían trabajarse
  ensure(56)
  const colW = (CONTENT_W - 8) / 2
  const startY = y
  const miniList = (x: number, title: string, ids: DimensionId[], c: RGB) => {
    let yy = startY
    fill(C.soft)
    doc.roundedRect(x, yy, colW, 12 + ids.length * 9, 3, 3, 'F')
    fill(c)
    doc.circle(x + 5, yy + 6, 1.2, 'F')
    font(9, 'bold')
    color(C.ink)
    doc.text(clean(title), x + 8.5, yy + 7)
    yy += 12
    ids.forEach((d) => {
      font(8.5)
      color(C.ink)
      doc.text(clean(DIMENSIONS[d].name), x + 5, yy + 2.5)
      color(C.ink2)
      doc.text(`${scores[d]} · ${levelFor(scores[d]).label}`, x + colW - 5, yy + 2.5, { align: 'right' })
      bar(x + 5, yy + 4.2, colW - 10, scores[d], c, 1.5)
      yy += 9
    })
    return yy
  }
  const end1 = miniList(M, 'Dimensiones más desarrolladas', profile.strengths, C.s1)
  const end2 = miniList(M + colW + 8, 'Podrían trabajarse más', profile.growthAreas, C.s2)
  y = Math.max(end1, end2) + 8

  // =====================================================================
  // GRÁFICO RADAR + PUNTUACIONES
  // =====================================================================
  newPage()
  sectionTitle('Perfil visual', 'Gráfico radar y puntuaciones')
  radar(PAGE_W / 2, y + 52, 44, scores, { grid: C.line, label: C.ink2, line: C.s1, fillOpacity: 0.14, labels: true, labelSize: 8 })
  y += 112
  font(10, 'bold')
  color(C.ink)
  doc.text('Puntuaciones (0-100)', M, y)
  y += 5
  ;[...DIMENSION_ORDER]
    .sort((a, b) => scores[b] - scores[a] || DIMENSION_ORDER.indexOf(a) - DIMENSION_ORDER.indexOf(b))
    .forEach((d) => {
      const isS = profile.strengths.includes(d)
      const isG = profile.growthAreas.includes(d)
      const c: RGB = isS ? C.s1 : isG ? C.s2 : [184, 190, 201]
      font(9)
      color(C.ink)
      doc.text(clean(DIMENSIONS[d].name), M, y + 3.2)
      bar(M + 58, y + 1.2, 84, scores[d], c, 2.6)
      font(9, 'bold')
      doc.text(String(scores[d]), M + 146, y + 3.4, { align: 'right' })
      font(8.5)
      color(C.ink3)
      doc.text(levelFor(scores[d]).label, PAGE_W - M, y + 3.3, { align: 'right' })
      y += 7.4
    })
  y += 2
  const legend = (x: number, c: RGB, t: string) => {
    fill(c)
    doc.circle(x, y + 1, 1.1, 'F')
    font(7.5)
    color(C.ink2)
    doc.text(t, x + 2.5, y + 2)
    return x + 2.5 + doc.getTextWidth(t) + 7
  }
  let lx = legend(M + 1, C.s1, 'Fortalezas (5 más altas)')
  lx = legend(lx, C.s2, 'Áreas de desarrollo (3 más bajas)')
  if (DIMENSION_ORDER.length > profile.strengths.length + profile.growthAreas.length) legend(lx, [184, 190, 201], 'Intermedias')

  // =====================================================================
  // DIMENSIONES EN DETALLE
  // =====================================================================
  newPage()
  sectionTitle('Resultados individuales', 'Las diez dimensiones en detalle')
  flow('Los niveles describen tendencias según tus respuestas de hoy, no etiquetas fijas. Pueden variar con el tiempo y el contexto.', { size: 9, c: C.ink3 })
  y += 4
  DIMENSION_ORDER.forEach((d) => {
    const c = DIMENSIONS[d]
    const lvl = levelFor(scores[d])
    const t = c.levels[lvl.id]
    const h = 16 + para(t.meaning, { size: 9, dry: true, w: CONTENT_W }) + para(`En la vida cotidiana: ${t.example}`, { size: 8.5, dry: true, w: CONTENT_W - 8 }) + 10
    ensure(h)
    font(11, 'bold')
    color(C.ink)
    doc.text(clean(c.name), M, y + 4)
    font(11, 'bold')
    doc.text(String(scores[d]), PAGE_W - M, y + 4, { align: 'right' })
    font(8.5)
    color(C.ink3)
    doc.text(clean(`${lvl.label} · ${c.tagline}`), M, y + 9)
    bar(M, y + 11.5, CONTENT_W, scores[d], C.s1, 2)
    y += 17
    flow(t.meaning, { size: 9, c: C.ink2 })
    y += 1.5
    const eh = para(`En la vida cotidiana: ${t.example}`, { size: 8.5, dry: true, w: CONTENT_W - 8 })
    fill(C.soft)
    doc.roundedRect(M, y - 1, CONTENT_W, eh + 4, 2, 2, 'F')
    y += 1
    para(`En la vida cotidiana: ${t.example}`, { x: M + 4, size: 8.5, w: CONTENT_W - 8, c: C.ink2 })
    y += eh + 7
  })

  // =====================================================================
  // FORTALEZAS
  // =====================================================================
  newPage()
  sectionTitle('Fortalezas', 'Tus cinco dimensiones más destacadas')
  flow(strengthsIntro(scores, profile.strengths), { size: 9.5, c: C.ink3 })
  y += 4
  profile.strengths.forEach((d, i) => {
    const c = DIMENSIONS[d]
    const blockH =
      13 +
      para(c.strength.contributes, { size: 9, dry: true }) +
      6 +
      c.strength.leverage.reduce((n, l) => n + para(l, { x: M + 4, w: CONTENT_W - 4, size: 9, dry: true }) + 1.2, 0) +
      1 +
      para(`Especialmente útil en: ${c.strength.situations.join(' · ')}.`, { size: 8.5, dry: true })
    ensure(blockH)
    fill(C.s1)
    doc.circle(M + 3, y + 2.6, 3, 'F')
    font(8, 'bold')
    color(C.white)
    doc.text(String(i + 1), M + 3, y + 3.7, { align: 'center' })
    font(11.5, 'bold')
    color(C.ink)
    doc.text(clean(c.name), M + 9, y + 4)
    font(9)
    color(C.ink3)
    doc.text(`${scores[d]} · ${levelFor(scores[d]).label}`, PAGE_W - M, y + 4, { align: 'right' })
    y += 9
    font(8.5, 'bold')
    color(C.ink)
    doc.text('Qué puede aportarte', M, y + 2)
    y += 4
    flow(c.strength.contributes, { size: 9 })
    y += 2
    ensure(8)
    font(8.5, 'bold')
    color(C.ink)
    doc.text('Cómo aprovecharla', M, y + 2)
    y += 4
    c.strength.leverage.forEach((l) => bullet(l, { size: 9 }))
    y += 1
    flow(`Especialmente útil en: ${c.strength.situations.join(' · ')}.`, { size: 8.5, c: C.ink3 })
    y += 7
  })

  // =====================================================================
  // ÁREAS DE MEJORA
  // =====================================================================
  newPage()
  sectionTitle('Áreas de desarrollo', 'Dónde puedes seguir creciendo')
  flow(growthIntro(scores, profile.growthAreas), { size: 9.5, c: C.ink3 })
  y += 4
  profile.growthAreas.forEach((d) => {
    const c = DIMENSIONS[d]
    ensure(40)
    fill(C.s2)
    doc.circle(M + 2, y + 2.6, 1.6, 'F')
    font(11.5, 'bold')
    color(C.ink)
    doc.text(clean(c.name), M + 6, y + 4)
    font(9)
    color(C.ink3)
    doc.text(`${scores[d]} · ${levelFor(scores[d]).label}`, PAGE_W - M, y + 4, { align: 'right' })
    y += 9
    const sub = (t: string) => {
      ensure(10)
      font(8.5, 'bold')
      color(C.ink)
      doc.text(clean(t), M, y + 2)
      y += 4
    }
    sub('Qué podrías trabajar')
    c.growth.aspects.forEach((a) => bullet(a, { size: 9, dot: C.ink3 }))
    y += 1
    sub('Recomendaciones prácticas')
    c.growth.recommendations.forEach((a) => bullet(a, { size: 9 }))
    y += 1
    const exH = para(c.growth.exercise.description, { size: 9, dry: true, w: CONTENT_W - 8 }) + 9
    ensure(exH + 2)
    fill(C.soft)
    doc.roundedRect(M, y, CONTENT_W, exH, 2, 2, 'F')
    font(8.5, 'bold')
    color(C.accent)
    doc.text(clean(`Ejercicio: ${c.growth.exercise.title}`), M + 4, y + 5)
    y += 7
    para(c.growth.exercise.description, { x: M + 4, w: CONTENT_W - 8, size: 9 })
    y += exH - 5
    sub('Para incorporar a tu rutina')
    c.growth.routine.forEach((a) => bullet(a, { size: 9, dot: C.ink3 }))
    y += 7
  })

  // =====================================================================
  // PLAN DE DESARROLLO
  // =====================================================================
  newPage()
  sectionTitle('Plan de desarrollo personal', 'Las próximas cuatro semanas')
  flow('Plan generado a partir de tus puntuaciones: se apoya en tus tres dimensiones más altas para trabajar las tres con más margen. Adáptalo a tu situación personal.', { size: 9.5, c: C.ink3 })
  y += 4
  ensure(34)
  const pStart = y
  const twoCol = (x: number, title: string, ids: DimensionId[], c: RGB) => {
    let yy = pStart
    font(9.5, 'bold')
    color(C.ink)
    doc.text(clean(title), x, yy + 3)
    yy += 7
    ids.forEach((d) => {
      fill(c)
      doc.circle(x + 1.2, yy + 1.4, 1, 'F')
      font(9)
      color(C.ink)
      doc.text(clean(DIMENSIONS[d].name), x + 4.5, yy + 2.5)
      color(C.ink3)
      doc.text(levelFor(scores[d]).label, x + colW, yy + 2.5, { align: 'right' })
      yy += 6
    })
    return yy
  }
  y = Math.max(twoCol(M, 'Fortalezas que conviene aprovechar', plan.strengths, C.s1), twoCol(M + colW + 8, 'Áreas que se podrían trabajar', plan.growth, C.s2)) + 6

  const subTitle = (t: string) => {
    ensure(14)
    font(11, 'bold')
    color(C.ink)
    doc.text(clean(t), M, y + 4)
    y += 8
  }
  subTitle('Cinco recomendaciones prácticas')
  plan.recommendations.forEach((r, i) => {
    const h = para(r.text, { x: M + 8, w: CONTENT_W - 8, size: 9.5, dry: true })
    ensure(h + 3)
    fill([237, 242, 253])
    doc.circle(M + 2.8, y + 2.2, 2.8, 'F')
    font(8, 'bold')
    color(C.accent)
    doc.text(String(i + 1), M + 2.8, y + 3.2, { align: 'center' })
    para(r.text, { x: M + 8, w: CONTENT_W - 8, size: 9.5 })
    y += h + 2.5
  })
  y += 3
  subTitle('Objetivos personales sugeridos')
  plan.goals.forEach((g) => {
    const h = para(g.text, { x: M + 4, w: CONTENT_W - 8, size: 9, dry: true }) + 9
    ensure(h + 2)
    fill(C.soft)
    doc.roundedRect(M, y, CONTENT_W, h, 2, 2, 'F')
    font(8.5, 'bold')
    color(C.ink)
    doc.text(clean(DIMENSIONS[g.dimension].name), M + 4, y + 5)
    y += 7
    para(g.text, { x: M + 4, w: CONTENT_W - 8, size: 9 })
    y += h - 7 + 2.5
  })
  y += 3
  subTitle('Acciones semanales')
  const done = new Set(assessment.plan.done)
  plan.weeks.forEach((w) => {
    ensure(22)
    font(9.5, 'bold')
    color(C.accent)
    doc.text(clean(w.title), M, y + 3)
    y += 6.5
    w.actions.forEach((a) => {
      const h = para(a.text, { x: M + 7, w: CONTENT_W - 7, size: 9, dry: true })
      ensure(h + 1.5)
      stroke(C.ink3)
      doc.setLineWidth(0.3)
      doc.roundedRect(M + 0.5, y + 0.4, 3.4, 3.4, 0.6, 0.6, done.has(a.key) ? 'FD' : 'S')
      if (done.has(a.key)) {
        fill(C.accent)
        doc.roundedRect(M + 0.5, y + 0.4, 3.4, 3.4, 0.6, 0.6, 'F')
        stroke(C.white)
        doc.setLineWidth(0.5)
        doc.lines([[0.8, 0.9], [1.6, -1.8]], M + 1.3, y + 2.1)
      }
      para(a.text, { x: M + 7, w: CONTENT_W - 7, size: 9 })
      y += h + 1.5
    })
    y += 3
  })

  y += 4
  ensure(30)
  fill(C.soft)
  const noteText =
    'Cómo se calculan las puntuaciones: cada dimensión se obtiene solo con sus cinco respuestas (escala 1-5). Los ítems formulados en sentido contrario se invierten (6 - respuesta), se calcula la media y se transforma a 0-100 con la fórmula (media - 1) / 4 x 100. Personalidad 360 es una herramienta orientativa de autoconocimiento: no es una prueba clínica ni un diagnóstico psicológico, y un cuestionario breve no puede describir por completo a una persona.'
  const nh = para(noteText, { x: M + 5, w: CONTENT_W - 10, size: 8, dry: true }) + 8
  doc.roundedRect(M, y, CONTENT_W, nh, 2, 2, 'F')
  y += 4
  para(noteText, { x: M + 5, w: CONTENT_W - 10, size: 8, c: C.ink3 })

  // ---------- cabeceras y pies ----------
  const pages = doc.getNumberOfPages()
  for (let p = 2; p <= pages; p++) {
    doc.setPage(p)
    font(7.5, 'bold')
    color(C.accent)
    doc.text('PERSONALIDAD 360', M, 13, { charSpace: 0.5 })
    font(7.5)
    color(C.ink3)
    doc.text(clean(`${name ? `${name} · ` : ''}${date}`), PAGE_W - M, 13, { align: 'right' })
    stroke(C.line)
    doc.setLineWidth(0.2)
    doc.line(M, 16, PAGE_W - M, 16)
    doc.line(M, PAGE_H - 13, PAGE_W - M, PAGE_H - 13)
    doc.text('Informe orientativo de autoconocimiento · No constituye un diagnóstico', M, PAGE_H - 8.5)
    doc.text(`${p} / ${pages}`, PAGE_W - M, PAGE_H - 8.5, { align: 'right' })
  }

  return doc.output('blob')
}
