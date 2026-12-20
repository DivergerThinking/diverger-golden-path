// Avisos de las dependencias de una aplicación en mantenimiento (harness#1100, ADR 0100 del harness). Lo lanza
// .github/workflows/dependencias.yml:
//   - ci-roto: el CI de una PR de Dependabot ha fallado. Abre la issue TITULO_CI o, si ya está abierta, la alimenta con
//     un comentario, para que alguien corrija la PR o la cierre. Lee PRS (los pull_requests de la ejecución, en JSON),
//     RAMA y EJECUCION (su enlace) del entorno.
//   - auditoria: la revisión semanal. Ejecuta npm audit con las excepciones de .github/diverger/excepciones-sca.json y,
//     si algo pondría el CI en rojo o una excepción caduca en pocos días, abre o alimenta la issue TITULO_AUDITORIA.
// Las issues se escriben con el gh del runner y el GITHUB_TOKEN del job (GH_TOKEN). Nada de lo que viene de la PR se
// interpola en una orden: va como argumento.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { EXCEPCIONES, ejecutarNpmAudit, evaluar, porCaducar } from "./auditar-dependencias.mjs";

export const TITULO_CI = "Una actualización de dependencias rompe el CI";
export const TITULO_AUDITORIA = "La auditoría de dependencias necesita atención";
const MAX_LINEAS = 30;

/** El texto de la issue o del comentario cuando falla el CI de una PR de Dependabot. */
export function cuerpoCiRoto({ prs, rama, ejecucion }) {
  const numeros = (Array.isArray(prs) ? prs : []).map((pr) => Number(pr?.number)).filter((n) => Number.isInteger(n) && n > 0);
  const cuales = numeros.length ? numeros.map((n) => `#${n}`).join(", ") : `la de la rama \`${String(rama ?? "").slice(0, 200)}\``;
  return [
    `El CI de la PR de Dependabot ${cuales} ha fallado: ${ejecucion}.`,
    "",
    "Una actualización de dependencias que no pasa el CI no se integra. Mira qué comprobación falla en la ejecución:",
    "- si la actualización rompe el código, corrígelo en la rama de la PR, empezando por un test que lo reproduzca;",
    "- si la versión nueva no se puede usar todavía, cierra la PR, y Dependabot no la vuelve a proponer.",
    "",
    "Esta issue la abre `.github/workflows/dependencias.yml`. Cada fallo nuevo de una PR de Dependabot se añade aquí como comentario.",
  ].join("\n");
}

/** El texto de la revisión semanal, o null si no hay nada que avisar. */
export function cuerpoAuditoria({ errores, porCaducar: caducan, hoy }) {
  const lineas = [...(errores ?? []), ...(caducan ?? [])];
  if (!lineas.length) return null;
  const mostradas = lineas.slice(0, MAX_LINEAS).map((l) => `- ${l}`);
  if (lineas.length > MAX_LINEAS) mostradas.push(`- Y ${lineas.length - MAX_LINEAS} más.`);
  return [
    `La revisión de las dependencias del ${hoy} ha encontrado esto:`,
    "",
    ...mostradas,
    "",
    "Si no se arregla, el CI de la próxima PR se pondrá en rojo. Actualiza la dependencia o, si no hay versión corregida, " +
      `renueva la excepción con su motivo en \`${EXCEPCIONES}\` (ADR 0072 del harness).`,
    "",
    "Esta issue la abre `.github/workflows/dependencias.yml` cada semana. Si sigue abierta, cada revisión se añade aquí como comentario.",
  ].join("\n");
}

/** Abre la issue con ese título o, si ya hay una abierta con el mismo título, le añade el texto como comentario. */
export function avisar({ titulo, cuerpo, gh }) {
  const abiertas = JSON.parse(gh(["issue", "list", "--state", "open", "--search", `${titulo} in:title`,
    "--json", "number,title", "--limit", "50"]) || "[]");
  const misma = abiertas.find((issue) => issue.title === titulo);
  if (misma) {
    gh(["issue", "comment", String(misma.number), "--body", cuerpo]);
    return { issue: misma.number, nueva: false };
  }
  const url = gh(["issue", "create", "--title", titulo, "--body", cuerpo]).trim();
  return { issue: Number(url.split("/").pop()) || null, nueva: true };
}

function ghDelRunner(argumentos) {
  return execFileSync("gh", argumentos, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
}

export function principal(modo, { entorno = process.env, gh = ghDelRunner, auditar = ejecutarNpmAudit,
  leer = (ruta) => readFileSync(ruta, "utf8") } = {}) {
  if (modo === "ci-roto") {
    let prs;
    try {
      prs = JSON.parse(entorno.PRS || "[]");
    } catch {
      prs = [];
    }
    return avisar({ titulo: TITULO_CI, cuerpo: cuerpoCiRoto({ prs, rama: entorno.RAMA, ejecucion: entorno.EJECUCION }), gh });
  }
  if (modo === "auditoria") {
    const hoy = entorno.AUDITORIA_HOY || new Date().toISOString().slice(0, 10);
    const auditoria = JSON.parse(auditar());
    const errores = [];
    let fichero = { excepciones: [] };
    if (auditoria?.error || typeof auditoria?.vulnerabilities !== "object" || auditoria.vulnerabilities === null) {
      errores.push(`No se ha podido auditar las dependencias: ${auditoria?.error?.summary ?? "npm audit no dio un resultado"}`);
    } else {
      try {
        fichero = JSON.parse(leer(EXCEPCIONES));
      } catch {
        errores.push(`No se puede leer ${EXCEPCIONES}, o no es un JSON válido`);
      }
      if (!errores.length) errores.push(...evaluar(auditoria, fichero, hoy).errores);
    }
    const cuerpo = cuerpoAuditoria({ errores, porCaducar: porCaducar(fichero, hoy), hoy });
    return cuerpo ? avisar({ titulo: TITULO_AUDITORIA, cuerpo, gh }) : { issue: null, nueva: false };
  }
  throw new Error(`Modo desconocido: ${modo}. Usa ci-roto o auditoria.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    const resultado = principal(process.argv[2]);
    console.log(resultado.issue ? `Issue #${resultado.issue}${resultado.nueva ? " abierta" : " alimentada"}.` : "Nada que avisar.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
