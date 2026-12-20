// Tipos de scripts/dependencias.mjs, para sus tests (harness#1100).
export const TITULO_CI: string;
export const TITULO_AUDITORIA: string;
export type Gh = (argumentos: string[]) => string;
export interface Resultado { issue: number | null; nueva: boolean }
export function cuerpoCiRoto(datos: { prs: unknown; rama?: string; ejecucion?: string }): string;
export function cuerpoAuditoria(datos: { errores?: string[]; porCaducar?: string[]; hoy: string }): string | null;
export function avisar(datos: { titulo: string; cuerpo: string; gh: Gh }): Resultado;
export function principal(modo: string, opciones?: { entorno?: Record<string, string | undefined>; gh?: Gh;
  auditar?: () => string; leer?: (ruta: string) => string }): Resultado;
