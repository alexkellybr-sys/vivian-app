import { parseStamp } from "./summary"
import type { BraceletSummary, TrackerInfo } from "./types"

// Avisos do rastreador GPS (aprovados): bateria baixa e rastreador sem sinal
export const BATTERY_LOW_PCT = 20 // %
export const BATTERY_LOW_VOLTS = 3.6 // quando o aparelho manda a tensão em vez da %
export const NO_SIGNAL_MIN = 10 // minutos sem sinal

export type TrackerAlert = { key: string; nfc: string; bebe: string; tipo: "bateria" | "sinal"; titulo: string; detalhe: string }

export function trackerAlerts(info: Record<string, TrackerInfo> | undefined, pulseiras: BraceletSummary[], now = Date.now()): TrackerAlert[] {
  const out: TrackerAlert[] = []
  for (const [nfc, t] of Object.entries(info || {})) {
    if (!t || !t.imei || t.status === "não cadastrado no Traccar") continue
    const bebe = pulseiras.find((p) => p.nfc.replace(/^0+(?=.)/, "") === nfc)?.bebe || ""
    const b = t.bateria || ""
    const pct = /^(\d+)%$/.exec(b)
    const volts = /^([\d.]+) V$/.exec(b)
    if ((pct && Number(pct[1]) <= BATTERY_LOW_PCT) || (volts && Number(volts[1]) <= BATTERY_LOW_VOLTS))
      out.push({ key: `bat|${nfc}`, nfc, bebe, tipo: "bateria", titulo: `Bateria baixa do rastreador (${b})`, detalhe: "Carregue ou troque o rastreador desta pulseira." })
    const last = t.sinal ? parseStamp(t.sinal) : null
    if (last && now - last.getTime() > NO_SIGNAL_MIN * 60000) {
      const min = Math.round((now - last.getTime()) / 60000)
      out.push({ key: `sinal|${nfc}|${t.sinal}`, nfc, bebe, tipo: "sinal", titulo: `Rastreador sem sinal há ${min >= 120 ? Math.round(min / 60) + " h" : min + " min"}`, detalhe: `Último sinal ${t.sinal}. Confira se está ligado, com bateria e com sinal de celular.` })
    }
  }
  return out
}
