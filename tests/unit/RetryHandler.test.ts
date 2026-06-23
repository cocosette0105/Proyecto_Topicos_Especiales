import { executeWithRetry } from "../../src/core/RetryHandler";
import { SmartFetchError } from "../../src/errors/SmartFetchError";
import { NetworkError } from "../../src/errors/NetworkError";

describe("executeWithRetry", () => {
  it("retorna el resultado en el primer intento si tiene éxito", async () => {
    const fn = jest.fn().mockResolvedValue("exitoso");

    const resultado = await executeWithRetry(fn, 3);

    expect(resultado).toBe("exitoso");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("reintenta después de un error de servidor 5xx", async () => {
    const errorServidor = new SmartFetchError("Error interno", 500, "/test");
    const fn = jest
      .fn()
      .mockRejectedValueOnce(errorServidor)
      .mockResolvedValue("exitoso en reintento");

    const resultado = await executeWithRetry(fn, 3);

    expect(resultado).toBe("exitoso en reintento");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("reintenta después de un error de red (TypeError)", async () => {
    const errorRed = new TypeError("Failed to fetch");
    const fn = jest
      .fn()
      .mockRejectedValueOnce(errorRed)
      .mockResolvedValue("exitoso tras error de red");

    const resultado = await executeWithRetry(fn, 3);

    expect(resultado).toBe("exitoso tras error de red");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("no reintenta con errores de cliente 4xx", async () => {
    const errorCliente = new SmartFetchError("No encontrado", 404, "/test");
    const fn = jest.fn().mockRejectedValue(errorCliente);

    await expect(executeWithRetry(fn, 3)).rejects.toThrow(SmartFetchError);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("lanza el último error después de agotar todos los intentos", async () => {
    const errorServidor = new SmartFetchError("Error interno", 503, "/test");
    const fn = jest.fn().mockRejectedValue(errorServidor);

    await expect(executeWithRetry(fn, 3)).rejects.toThrow(SmartFetchError);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("realiza al menos 1 intento aunque maxAttempts sea 0", async () => {
    const fn = jest.fn().mockResolvedValue("ok");

    await executeWithRetry(fn, 0);

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("realiza exactamente 1 intento con maxAttempts igual a 1", async () => {
    const errorServidor = new SmartFetchError("Error", 500, "/test");
    const fn = jest.fn().mockRejectedValue(errorServidor);

    await expect(executeWithRetry(fn, 1)).rejects.toThrow();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("reintenta con NetworkError", async () => {
    const networkError = new NetworkError("/test", new Error("ECONNREFUSED"));
    const fn = jest
      .fn()
      .mockRejectedValueOnce(networkError)
      .mockResolvedValue("recuperado");

    const resultado = await executeWithRetry(fn, 2);

    expect(resultado).toBe("recuperado");
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
