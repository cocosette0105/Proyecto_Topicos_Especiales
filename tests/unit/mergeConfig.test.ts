import { mergeConfig, buildUrl } from "../../src/utils/mergeConfig";
import { SmartFetchConfig } from "../../src/types/SmartFetchConfig";
import { RequestConfig } from "../../src/types/RequestConfig";

describe("mergeConfig", () => {
  it("combina las cabeceras globales con las de la petición", () => {
    const globalConfig: SmartFetchConfig = {
      headers: { Authorization: "Bearer token123" },
    };

    const requestConfig: RequestConfig = {
      method: "GET",
      url: "/usuarios",
      headers: { "X-Custom": "valor" },
    };

    const resultado = mergeConfig(globalConfig, requestConfig);

    expect(resultado.headers).toEqual({
      Authorization: "Bearer token123",
      "X-Custom": "valor",
    });
  });

  it("las cabeceras de la petición sobreescriben las globales", () => {
    const globalConfig: SmartFetchConfig = {
      headers: { Authorization: "Bearer global" },
    };

    const requestConfig: RequestConfig = {
      method: "GET",
      url: "/usuarios",
      headers: { Authorization: "Bearer especifico" },
    };

    const resultado = mergeConfig(globalConfig, requestConfig);

    expect(resultado.headers?.Authorization).toBe("Bearer especifico");
  });

  it("usa el timeout global cuando no se especifica en la petición", () => {
    const globalConfig: SmartFetchConfig = { timeout: 5000 };
    const requestConfig: RequestConfig = { method: "GET", url: "/test" };

    const resultado = mergeConfig(globalConfig, requestConfig);

    expect(resultado.timeout).toBe(5000);
  });

  it("el timeout de la petición tiene prioridad sobre el global", () => {
    const globalConfig: SmartFetchConfig = { timeout: 5000 };
    const requestConfig: RequestConfig = {
      method: "GET",
      url: "/test",
      timeout: 1000,
    };

    const resultado = mergeConfig(globalConfig, requestConfig);

    expect(resultado.timeout).toBe(1000);
  });

  it("usa los reintentos globales cuando no se especifican en la petición", () => {
    const globalConfig: SmartFetchConfig = { retries: 3 };
    const requestConfig: RequestConfig = { method: "GET", url: "/test" };

    const resultado = mergeConfig(globalConfig, requestConfig);

    expect(resultado.retries).toBe(3);
  });

  it("maneja configuración global sin cabeceras", () => {
    const globalConfig: SmartFetchConfig = {};
    const requestConfig: RequestConfig = {
      method: "POST",
      url: "/datos",
      headers: { "Content-Type": "application/json" },
    };

    const resultado = mergeConfig(globalConfig, requestConfig);

    expect(resultado.headers).toEqual({ "Content-Type": "application/json" });
  });
});

describe("buildUrl", () => {
  it("retorna la URL tal cual si ya es absoluta", () => {
    const url = buildUrl("https://api.example.com/usuarios");
    expect(url).toBe("https://api.example.com/usuarios");
  });

  it("combina baseUrl con una ruta relativa sin barra inicial", () => {
    const url = buildUrl("usuarios", "https://api.example.com");
    expect(url).toBe("https://api.example.com/usuarios");
  });

  it("combina baseUrl con una ruta relativa con barra inicial", () => {
    const url = buildUrl("/usuarios", "https://api.example.com");
    expect(url).toBe("https://api.example.com/usuarios");
  });

  it("elimina la barra final de baseUrl antes de combinar", () => {
    const url = buildUrl("/productos", "https://api.example.com/");
    expect(url).toBe("https://api.example.com/productos");
  });

  it("agrega parámetros de búsqueda como query string", () => {
    const url = buildUrl("https://api.example.com/buscar", undefined, {
      pagina: 2,
      limite: 10,
    });
    expect(url).toContain("pagina=2");
    expect(url).toContain("limite=10");
  });

  it("convierte parámetros booleanos a string correctamente", () => {
    const url = buildUrl("https://api.example.com/items", undefined, {
      activo: true,
    });
    expect(url).toContain("activo=true");
  });

  it("no agrega query string si params está vacío", () => {
    const url = buildUrl("https://api.example.com/items", undefined, {});
    expect(url).toBe("https://api.example.com/items");
    expect(url).not.toContain("?");
  });
});
