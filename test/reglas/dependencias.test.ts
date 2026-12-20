// Las dependencias de una aplicación en mantenimiento (harness#1100, ADR 0100 del harness): Dependabot propone las
// actualizaciones, dependencias.yml avisa en una issue cuando el CI de una de sus PR falla o cuando la auditoría
// semanal encuentra algo, y la auditoría avisa de una excepción que caduca pronto.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { avisar, cuerpoAuditoria, cuerpoCiRoto, principal, TITULO_AUDITORIA, TITULO_CI } from "../../scripts/dependencias.mjs";
import { DIAS_DE_AVISO, porCaducar } from "../../scripts/auditar-dependencias.mjs";

const RAIZ = join(import.meta.dirname, "..", "..");
const leer = (ruta: string): string => readFileSync(join(RAIZ, ruta), "utf8");
const MOTIVO = "Solo llega a herramientas de desarrollo y no hay versión corregida.";

interface Llamada { argumentos: string[] }

/** Un gh de mentira: devuelve las issues abiertas que se le den y apunta lo que se le pide. */
function ghFalso(abiertas: { number: number; title: string }[] = []): { gh: (a: string[]) => string; llamadas: Llamada[] } {
  const llamadas: Llamada[] = [];
  const gh = (argumentos: string[]): string => {
    llamadas.push({ argumentos });
    if (argumentos[1] === "list") return JSON.stringify(abiertas);
    if (argumentos[1] === "create") return "https://github.com/acme/app/issues/42\n";
    return "";
  };
  return { gh, llamadas };
}

describe("dependabot.yml", () => {
  it("propone cada semana las actualizaciones de npm y de GitHub Actions", () => {
    const config = parse(leer(".github/dependabot.yml")) as {
      version: number; updates: { "package-ecosystem": string; directory: string; schedule: { interval: string } }[];
    };
    expect(config.version).toBe(2);
    expect(config.updates.map((u) => u["package-ecosystem"]).sort()).toEqual(["github-actions", "npm"]);
    for (const u of config.updates) {
      expect(u.directory).toBe("/");
      expect(u.schedule.interval).toBe("weekly");
    }
  });
});

describe("dependencias.yml", () => {
  const workflow = parse(leer(".github/workflows/dependencias.yml")) as {
    on: Record<string, unknown>; permissions: Record<string, string>;
    jobs: Record<string, { if: string; permissions: Record<string, string>; steps: { run?: string; env?: Record<string, string> }[] }>;
  };

  it("se lanza al terminar el CI y cada semana, con permisos de solo lectura salvo las issues", () => {
    expect(workflow.on.workflow_run).toEqual({ workflows: ["ci"], types: ["completed"] });
    expect(workflow.on.schedule).toBeDefined();
    expect(workflow.permissions).toEqual({ contents: "read" });
    for (const job of Object.values(workflow.jobs)) {
      expect(job.permissions).toEqual({ contents: "read", issues: "write" });
    }
  });

  it("solo avisa del CI cuando falla en una PR de Dependabot", () => {
    const condicion = workflow.jobs["ci-de-dependabot"]?.if ?? "";
    expect(condicion).toContain("github.event.workflow_run.conclusion == 'failure'");
    expect(condicion).toContain("github.event.workflow_run.actor.login == 'dependabot[bot]'");
    expect(condicion).toContain("github.event.workflow_run.event == 'pull_request'");
  });

  it("lo que viene de la ejecución llega por env, nunca interpolado en run", () => {
    for (const job of Object.values(workflow.jobs)) {
      for (const paso of job.steps) {
        expect(paso.run ?? "").not.toMatch(/\$\{\{/);
      }
    }
    const paso = workflow.jobs["ci-de-dependabot"]?.steps.find((s) => s.run === "node scripts/dependencias.mjs ci-roto");
    expect(paso?.env?.RAMA).toBe("${{ github.event.workflow_run.head_branch }}");
  });
});

describe("el aviso en una issue", () => {
  it("abre la issue si no hay ninguna abierta con ese título", () => {
    const { gh, llamadas } = ghFalso([{ number: 7, title: "Otra issue" }]);
    expect(avisar({ titulo: TITULO_CI, cuerpo: "texto", gh })).toEqual({ issue: 42, nueva: true });
    expect(llamadas.at(-1)?.argumentos).toEqual(["issue", "create", "--title", TITULO_CI, "--body", "texto"]);
  });

  it("la alimenta con un comentario si ya está abierta, en lugar de abrir otra", () => {
    const { gh, llamadas } = ghFalso([{ number: 12, title: TITULO_CI }]);
    expect(avisar({ titulo: TITULO_CI, cuerpo: "otro fallo", gh })).toEqual({ issue: 12, nueva: false });
    expect(llamadas.at(-1)?.argumentos).toEqual(["issue", "comment", "12", "--body", "otro fallo"]);
    expect(llamadas.some((l) => l.argumentos[1] === "create")).toBe(false);
  });

  it("el CI roto de una PR de Dependabot dice qué PR y qué ejecución", () => {
    const { gh, llamadas } = ghFalso();
    principal("ci-roto", { gh, entorno: { PRS: JSON.stringify([{ number: 31 }]), RAMA: "dependabot/npm_and_yarn/menores-1",
      EJECUCION: "https://github.com/acme/app/actions/runs/9" } });
    const cuerpo = llamadas.at(-1)?.argumentos.at(-1) ?? "";
    expect(cuerpo).toContain("#31");
    expect(cuerpo).toContain("https://github.com/acme/app/actions/runs/9");
  });

  it("sin número de PR, nombra la rama, sin dejar que cierre el bloque de código", () => {
    expect(cuerpoCiRoto({ prs: [], rama: "dependabot/npm/x", ejecucion: "e" })).toContain("`dependabot/npm/x`");
  });
});

describe("la revisión semanal", () => {
  const limpia = JSON.stringify({ auditReportVersion: 2, vulnerabilities: {}, metadata: {} });
  const conExcepcion = (caduca: string) => JSON.stringify({ excepciones: [
    { aviso: "GHSA-fc5q-39xc-vjpf", paquete: "picomatch", motivo: MOTIVO, caduca }] });

  it("sin nada que avisar, no abre ninguna issue", () => {
    const { gh, llamadas } = ghFalso();
    const r = principal("auditoria", { gh, auditar: () => limpia, leer: () => JSON.stringify({ excepciones: [] }),
      entorno: { AUDITORIA_HOY: "2026-12-20" } });
    expect(r).toEqual({ issue: null, nueva: false });
    expect(llamadas).toEqual([]);
  });

  it(`una excepción que caduca en ${DIAS_DE_AVISO} días o menos abre la issue antes de poner el CI en rojo`, () => {
    const { gh, llamadas } = ghFalso();
    principal("auditoria", { gh, auditar: () => limpia, leer: () => conExcepcion("2026-12-30"),
      entorno: { AUDITORIA_HOY: "2026-12-20" } });
    expect(llamadas.at(-1)?.argumentos.slice(0, 4)).toEqual(["issue", "create", "--title", TITULO_AUDITORIA]);
    expect(llamadas.at(-1)?.argumentos.at(-1)).toContain("caduca el 2026-12-30");
  });

  it("una excepción que caduca más tarde no avisa", () => {
    expect(porCaducar(JSON.parse(conExcepcion("2027-02-01")), "2026-12-20")).toEqual([]);
    expect(porCaducar(JSON.parse(conExcepcion("2027-01-03")), "2026-12-20")).toHaveLength(1);
  });

  it("un aviso alto sin excepción, que pondría el CI en rojo, también abre la issue", () => {
    const grave = JSON.stringify({ auditReportVersion: 2, metadata: {}, vulnerabilities: { tar: { name: "tar", severity: "high",
      via: [{ name: "tar", title: "Fallo de tar", url: "https://github.com/advisories/GHSA-aaaa-bbbb-cccc", severity: "high" }] } } });
    const { gh, llamadas } = ghFalso();
    principal("auditoria", { gh, auditar: () => grave, leer: () => JSON.stringify({ excepciones: [] }),
      entorno: { AUDITORIA_HOY: "2026-12-20" } });
    expect(llamadas.at(-1)?.argumentos.at(-1)).toContain("GHSA-aaaa-bbbb-cccc");
  });

  it("una auditoría que no se ha podido hacer avisa, en lugar de darse por limpia", () => {
    expect(cuerpoAuditoria({ errores: ["No se ha podido auditar"], porCaducar: [], hoy: "2026-12-20" })).toContain("No se ha podido auditar");
    const { gh, llamadas } = ghFalso();
    principal("auditoria", { gh, auditar: () => JSON.stringify({ error: { summary: "sin red" } }), entorno: { AUDITORIA_HOY: "2026-12-20" } });
    expect(llamadas.at(-1)?.argumentos.at(-1)).toContain("sin red");
  });
});
