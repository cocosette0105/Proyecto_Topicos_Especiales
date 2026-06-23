import { InterceptorManager } from "../../src/interceptors/InterceptorManager";
import { RequestConfig } from "../../src/types/RequestConfig";
import { InterceptorFn } from "../../src/interceptors/types";

describe("InterceptorManager", () => {
  let manager: InterceptorManager<RequestConfig>;

  beforeEach(() => {
    manager = new InterceptorManager<RequestConfig>();
  });

  it("inicia sin interceptores registrados", () => {
    expect(manager.count()).toBe(0);
  });

  it("registra un interceptor y retorna su identificador", () => {
    const identidad: InterceptorFn<RequestConfig> = (config) => config;
    const id = manager.use(identidad);
    expect(id).toBe(0);
    expect(manager.count()).toBe(1);
  });

  it("registra múltiples interceptores con identificadores incrementales", () => {
    const identidad: InterceptorFn<RequestConfig> = (config) => config;
    const id1 = manager.use(identidad);
    const id2 = manager.use(identidad);
    const id3 = manager.use(identidad);

    expect(id1).toBe(0);
    expect(id2).toBe(1);
    expect(id3).toBe(2);
    expect(manager.count()).toBe(3);
  });

  it("elimina un interceptor por su identificador", () => {
    const identidad: InterceptorFn<RequestConfig> = (config) => config;
    const id = manager.use(identidad);
    manager.eject(id);
    expect(manager.count()).toBe(0);
  });

  it("no falla al intentar eliminar un identificador inválido", () => {
    expect(() => manager.eject(999)).not.toThrow();
  });

  it("aplica un interceptor que transforma la configuración", async () => {
    const config: RequestConfig = {
      method: "GET",
      url: "/test",
    };

    manager.use((req: RequestConfig) => ({
      ...req,
      headers: { Authorization: "Bearer interceptado" },
    }));

    const resultado = await manager.run(config);

    expect(resultado.headers?.Authorization).toBe("Bearer interceptado");
  });

  it("aplica interceptores en el orden en que fueron registrados", async () => {
    const pasos: number[] = [];

    manager.use((config: RequestConfig) => {
      pasos.push(1);
      return config;
    });

    manager.use((config: RequestConfig) => {
      pasos.push(2);
      return config;
    });

    manager.use((config: RequestConfig) => {
      pasos.push(3);
      return config;
    });

    await manager.run({ method: "GET", url: "/test" });

    expect(pasos).toEqual([1, 2, 3]);
  });

  it("encadena transformaciones de múltiples interceptores", async () => {
    const config: RequestConfig = { method: "GET", url: "/original" };

    manager.use((req: RequestConfig) => ({ ...req, url: "/paso-uno" }));
    manager.use((req: RequestConfig) => ({ ...req, url: "/paso-dos" }));

    const resultado = await manager.run(config);

    expect(resultado.url).toBe("/paso-dos");
  });

  it("soporta interceptores asíncronos", async () => {
    manager.use(async (config: RequestConfig) => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      return { ...config, headers: { "X-Async": "true" } };
    });

    const resultado = await manager.run({ method: "GET", url: "/test" });

    expect(resultado.headers?.["X-Async"]).toBe("true");
  });

  it("propaga el error si no hay manejador onRejected", async () => {
    manager.use(() => {
      throw new Error("Fallo en interceptor");
    });

    await expect(
      manager.run({ method: "GET", url: "/test" })
    ).rejects.toThrow("Fallo en interceptor");
  });

  it("recupera el flujo con onRejected cuando un interceptor falla", async () => {
    const config: RequestConfig = { method: "GET", url: "/test" };

    manager.use(
      () => {
        throw new Error("Fallo");
      },
      () => ({ ...config, url: "/recuperado" })
    );

    const resultado = await manager.run(config);
    expect(resultado.url).toBe("/recuperado");
  });
});
