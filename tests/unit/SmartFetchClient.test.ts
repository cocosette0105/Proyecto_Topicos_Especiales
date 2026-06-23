import { SmartFetchClient } from "../../src/core/SmartFetchClient";
import { SmartFetchError } from "../../src/errors/SmartFetchError";
import { TimeoutError } from "../../src/errors/TimeoutError";
import { RequestConfig } from "../../src/types/RequestConfig";
import { SmartFetchResponse } from "../../src/types/SmartFetchResponse";

const mockFetch = jest.fn();
global.fetch = mockFetch;

/**
 * Crea una respuesta fetch simulada con los datos y estado proporcionados.
 *
 * @param {unknown} data Datos del cuerpo de la respuesta
 * @param {number} status Código de estado HTTP
 * @param {boolean} ok Indica si la respuesta fue exitosa
 *
 * @returns {Response} Respuesta fetch simulada
 */
function crearRespuestaMock(
  data: unknown,
  status: number = 200,
  ok: boolean = true
): Response {
  return {
    ok,
    status,
    statusText: ok ? "OK" : "Error",
    headers: new Headers({ "content-type": "application/json" }),
    url: "https://api.example.com/test",
    json: jest.fn().mockResolvedValue(data),
    text: jest.fn().mockResolvedValue(String(data)),
  } as unknown as Response;
}

describe("SmartFetchClient", () => {
  let client: SmartFetchClient;

  beforeEach(() => {
    jest.clearAllMocks();
    client = SmartFetchClient.create({
      baseUrl: "https://api.example.com",
      retries: 1,
    });
  });

  describe("Métodos HTTP", () => {
    it("realiza una petición GET correctamente", async () => {
      const datosEsperados = { id: 1, nombre: "Producto" };
      mockFetch.mockResolvedValue(crearRespuestaMock(datosEsperados));

      const respuesta = await client.get("/productos/1");

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [url, opciones] = mockFetch.mock.calls[0];
      expect(url).toBe("https://api.example.com/productos/1");
      expect(opciones.method).toBe("GET");
      expect(respuesta.data).toEqual(datosEsperados);
      expect(respuesta.status).toBe(200);
    });

    it("realiza una petición POST con cuerpo JSON", async () => {
      const cuerpoEnvio = { nombre: "Nuevo Producto", precio: 99.99 };
      const datosRespuesta = { id: 42, ...cuerpoEnvio };
      mockFetch.mockResolvedValue(crearRespuestaMock(datosRespuesta, 201));

      const respuesta = await client.post("/productos", cuerpoEnvio);

      const [, opciones] = mockFetch.mock.calls[0];
      expect(opciones.method).toBe("POST");
      expect(JSON.parse(opciones.body)).toEqual(cuerpoEnvio);
      expect(respuesta.status).toBe(201);
    });

    it("realiza una petición PUT correctamente", async () => {
      const datos = { id: 1, nombre: "Actualizado" };
      mockFetch.mockResolvedValue(crearRespuestaMock(datos));

      await client.put("/productos/1", datos);

      const [, opciones] = mockFetch.mock.calls[0];
      expect(opciones.method).toBe("PUT");
    });

    it("realiza una petición PATCH correctamente", async () => {
      mockFetch.mockResolvedValue(crearRespuestaMock({ precio: 89.99 }));

      await client.patch("/productos/1", { precio: 89.99 });

      const [, opciones] = mockFetch.mock.calls[0];
      expect(opciones.method).toBe("PATCH");
    });

    it("realiza una petición DELETE correctamente", async () => {
      mockFetch.mockResolvedValue(crearRespuestaMock(null, 204));

      await client.delete("/productos/1");

      const [, opciones] = mockFetch.mock.calls[0];
      expect(opciones.method).toBe("DELETE");
    });
  });

  describe("Manejo de errores", () => {
    it("lanza SmartFetchError cuando el servidor responde con 4xx", async () => {
      mockFetch.mockResolvedValue(crearRespuestaMock(null, 404, false));

      await expect(client.get("/no-existe")).rejects.toThrow(SmartFetchError);
    });

    it("lanza SmartFetchError cuando el servidor responde con 5xx", async () => {
      mockFetch.mockResolvedValue(crearRespuestaMock(null, 500, false));

      await expect(client.get("/error-servidor")).rejects.toThrow(
        SmartFetchError
      );
    });

    it("lanza TimeoutError cuando la petición es cancelada por AbortController", async () => {
      mockFetch.mockImplementation(() => {
        const error = new DOMException("Aborted", "AbortError");
        return Promise.reject(error);
      });

      const clientConTimeout = SmartFetchClient.create({
        timeout: 100,
        retries: 1,
      });

      await expect(
        clientConTimeout.get("https://api.example.com/lento")
      ).rejects.toThrow(TimeoutError);
    });
  });

  describe("Interceptores", () => {
    it("aplica un interceptor de petición antes de enviar", async () => {
      mockFetch.mockResolvedValue(crearRespuestaMock({ ok: true }));

      client.requestInterceptors.use((config: RequestConfig) => ({
        ...config,
        headers: { ...config.headers, "X-Token": "abc123" },
      }));

      await client.get("/test");

      const [, opciones] = mockFetch.mock.calls[0];
      expect(opciones.headers["X-Token"]).toBe("abc123");
    });

    it("aplica un interceptor de respuesta después de recibir", async () => {
      mockFetch.mockResolvedValue(
        crearRespuestaMock({ valor: "original" })
      );

      client.responseInterceptors.use((respuesta: SmartFetchResponse<unknown>) => ({
        ...respuesta,
        data: { valor: "modificado" },
      }));

      const resultado = await client.get<{ valor: string }>("/test");

      expect((resultado.data as { valor: string }).valor).toBe("modificado");
    });
  });

  describe("Patrón Singleton", () => {
    it("getInstance retorna siempre la misma instancia", () => {
      const instancia1 = SmartFetchClient.getInstance();
      const instancia2 = SmartFetchClient.getInstance();
      expect(instancia1).toBe(instancia2);
    });

    it("create retorna siempre una nueva instancia independiente", () => {
      const instancia1 = SmartFetchClient.create();
      const instancia2 = SmartFetchClient.create();
      expect(instancia1).not.toBe(instancia2);
    });
  });

  describe("Parámetros de búsqueda", () => {
    it("agrega query params a la URL en peticiones GET", async () => {
      mockFetch.mockResolvedValue(crearRespuestaMock([]));

      await client.get("/productos", { params: { pagina: 2, limite: 10 } });

      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain("pagina=2");
      expect(url).toContain("limite=10");
    });
  });
});
