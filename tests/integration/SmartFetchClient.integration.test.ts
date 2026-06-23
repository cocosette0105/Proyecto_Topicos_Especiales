import * as http from "http";
import * as net from "net";
import { SmartFetchClient } from "../../src/core/SmartFetchClient";
import { SmartFetchError } from "../../src/errors/SmartFetchError";
import { TimeoutError } from "../../src/errors/TimeoutError";

type RouteHandler = (
  req: http.IncomingMessage,
  res: http.ServerResponse
) => void;

/**
 * Crea un servidor HTTP nativo de Node.js con las rutas proporcionadas
 * para usarse como servidor de pruebas de integración.
 *
 * @param {Record<string, RouteHandler>} rutas Mapa de "MÉTODO /ruta" a su manejador
 *
 * @returns {Promise<object>} Objeto con el servidor, la URL base y una función para cerrarlo
 */
async function crearServidorDePrueba(
  rutas: Record<string, RouteHandler>
): Promise<{
  server: http.Server;
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const server = http.createServer((req, res) => {
    const clave = `${req.method} ${req.url?.split("?")[0]}`;
    const manejador = rutas[clave];

    if (manejador) {
      manejador(req, res);
    } else {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ mensaje: "Ruta no encontrada" }));
    }
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address() as net.AddressInfo;
      const baseUrl = `http://127.0.0.1:${address.port}`;

      resolve({
        server,
        baseUrl,
        close: () =>
          new Promise((res) => {
            server.close(() => res());
          }),
      });
    });
  });
}

/**
 * Envía una respuesta JSON con el código de estado indicado.
 *
 * @param {http.ServerResponse} res Objeto de respuesta HTTP
 * @param {unknown} datos Datos a serializar como JSON
 * @param {number} status Código de estado HTTP de la respuesta
 */
function responderJson(
  res: http.ServerResponse,
  datos: unknown,
  status: number = 200
): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(datos));
}

/**
 * Lee el cuerpo de una petición HTTP y lo parsea como JSON.
 *
 * @param {http.IncomingMessage} req Objeto de petición HTTP
 *
 * @returns {Promise<unknown>} Promesa que resuelve con el cuerpo parseado
 */
function leerCuerpo(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    let datos = "";
    req.on("data", (chunk: Buffer) => {
      datos += chunk.toString();
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(datos));
      } catch {
        resolve(datos);
      }
    });
  });
}

describe("SmartFetchClient — Pruebas de integración", () => {
  let servidor: Awaited<ReturnType<typeof crearServidorDePrueba>>;
  let cliente: SmartFetchClient;

  beforeAll(async () => {
    servidor = await crearServidorDePrueba({
      "GET /usuarios": (_req, res) => {
        responderJson(res, [{ id: 1, nombre: "Ana" }]);
      },
      "GET /usuarios/5": (_req, res) => {
        responderJson(res, { id: 5, nombre: "Usuario de prueba" });
      },
      "POST /usuarios": async (req, res) => {
        const cuerpo = (await leerCuerpo(req)) as Record<string, unknown>;
        responderJson(res, { id: 99, ...cuerpo }, 201);
      },
      "PUT /usuarios/1": async (req, res) => {
        const cuerpo = (await leerCuerpo(req)) as Record<string, unknown>;
        responderJson(res, { id: 1, ...cuerpo });
      },
      "PATCH /usuarios/1": async (req, res) => {
        const cuerpo = (await leerCuerpo(req)) as Record<string, unknown>;
        responderJson(res, { id: 1, ...cuerpo });
      },
      "DELETE /usuarios/1": (_req, res) => {
        res.writeHead(204);
        res.end();
      },
      "GET /error-servidor": (_req, res) => {
        responderJson(res, { mensaje: "Error interno del servidor" }, 500);
      },
      "GET /no-encontrado": (_req, res) => {
        responderJson(res, { mensaje: "No encontrado" }, 404);
      },
      "GET /lento": (_req, res) => {
        setTimeout(() => {
          responderJson(res, { ok: true });
        }, 2000);
      },
    });
  });

  afterAll(async () => {
    await servidor.close();
  });

  beforeEach(() => {
    cliente = SmartFetchClient.create({
      baseUrl: servidor.baseUrl,
      retries: 1,
    });
  });

  describe("Peticiones GET", () => {
    it("obtiene una lista de usuarios correctamente", async () => {
      const respuesta = await cliente.get<{ id: number; nombre: string }[]>(
        "/usuarios"
      );

      expect(respuesta.status).toBe(200);
      expect(Array.isArray(respuesta.data)).toBe(true);
      expect(respuesta.data).toHaveLength(1);
      expect(respuesta.data[0].nombre).toBe("Ana");
    });

    it("obtiene un usuario por su id", async () => {
      const respuesta = await cliente.get<{ id: number; nombre: string }>(
        "/usuarios/5"
      );

      expect(respuesta.status).toBe(200);
      expect(respuesta.data.id).toBe(5);
    });
  });

  describe("Peticiones POST", () => {
    it("crea un nuevo usuario y retorna 201", async () => {
      const nuevoUsuario = { nombre: "Carlos", email: "carlos@test.com" };

      const respuesta = await cliente.post<{ id: number; nombre: string }>(
        "/usuarios",
        nuevoUsuario
      );

      expect(respuesta.status).toBe(201);
      expect(respuesta.data.id).toBe(99);
      expect(respuesta.data.nombre).toBe("Carlos");
    });
  });

  describe("Peticiones PUT", () => {
    it("actualiza completamente un usuario", async () => {
      const datos = { nombre: "Actualizado", email: "nuevo@test.com" };

      const respuesta = await cliente.put<{ id: number; nombre: string }>(
        "/usuarios/1",
        datos
      );

      expect(respuesta.status).toBe(200);
      expect(respuesta.data.nombre).toBe("Actualizado");
    });
  });

  describe("Peticiones PATCH", () => {
    it("actualiza parcialmente un usuario", async () => {
      const respuesta = await cliente.patch<{ id: number; nombre: string }>(
        "/usuarios/1",
        { nombre: "Parcial" }
      );

      expect(respuesta.status).toBe(200);
      expect(respuesta.data.nombre).toBe("Parcial");
    });
  });

  describe("Peticiones DELETE", () => {
    it("elimina un usuario y retorna 204", async () => {
      const respuesta = await cliente.delete("/usuarios/1");
      expect(respuesta.status).toBe(204);
    });
  });

  describe("Manejo de errores HTTP", () => {
    it("lanza SmartFetchError con código 500 en error de servidor", async () => {
      await expect(cliente.get("/error-servidor")).rejects.toThrow(
        SmartFetchError
      );

      try {
        await cliente.get("/error-servidor");
      } catch (error) {
        expect(error).toBeInstanceOf(SmartFetchError);
        expect((error as SmartFetchError).statusCode).toBe(500);
      }
    });

    it("lanza SmartFetchError con código 404 cuando el recurso no existe", async () => {
      try {
        await cliente.get("/no-encontrado");
      } catch (error) {
        expect(error).toBeInstanceOf(SmartFetchError);
        expect((error as SmartFetchError).statusCode).toBe(404);
      }
    });
  });

  describe("Reintentos automáticos", () => {
    it("reintenta automáticamente después de un error 500 y tiene éxito", async () => {
      let intentos = 0;

      const servidorInestable = await crearServidorDePrueba({
        "GET /inestable": (_req, res) => {
          intentos++;
          if (intentos < 2) {
            responderJson(res, { mensaje: "Error temporal" }, 500);
          } else {
            responderJson(res, { estable: true });
          }
        },
      });

      const clienteConReintentos = SmartFetchClient.create({
        baseUrl: servidorInestable.baseUrl,
        retries: 3,
      });

      try {
        const respuesta = await clienteConReintentos.get<{ estable: boolean }>(
          "/inestable"
        );
        expect(respuesta.data.estable).toBe(true);
        expect(intentos).toBe(2);
      } finally {
        await servidorInestable.close();
      }
    });

    it("lanza el error después de agotar los reintentos", async () => {
      const servidorFallido = await crearServidorDePrueba({
        "GET /siempre-falla": (_req, res) => {
          responderJson(res, { mensaje: "Siempre falla" }, 503);
        },
      });

      const clienteConReintentos = SmartFetchClient.create({
        baseUrl: servidorFallido.baseUrl,
        retries: 2,
      });

      try {
        await expect(
          clienteConReintentos.get("/siempre-falla")
        ).rejects.toThrow(SmartFetchError);
      } finally {
        await servidorFallido.close();
      }
    });
  });

  describe("Timeout", () => {
    it("lanza TimeoutError cuando la petición supera el tiempo configurado", async () => {
      const clienteConTimeout = SmartFetchClient.create({
        baseUrl: servidor.baseUrl,
        timeout: 100,
        retries: 1,
      });

      await expect(clienteConTimeout.get("/lento")).rejects.toThrow(
        TimeoutError
      );
    });
  });

  describe("Uso con promesas (.then/.catch)", () => {
    it("permite encadenar .then para manejar respuestas", () => {
      return cliente
        .get<{ id: number; nombre: string }[]>("/usuarios")
        .then((respuesta) => {
          expect(respuesta.status).toBe(200);
          expect(respuesta.data).toHaveLength(1);
        });
    });

    it("permite encadenar .catch para manejar errores", () => {
      return cliente
        .get("/no-encontrado")
        .then(() => {
          fail("No debería llegar aquí");
        })
        .catch((error: unknown) => {
          expect(error).toBeInstanceOf(SmartFetchError);
        });
    });
  });
});
