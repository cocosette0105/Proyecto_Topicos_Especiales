import { SmartFetchError } from "./SmartFetchError";

/**
 * Error lanzado cuando ocurre un fallo de red (ausencia de conexión, DNS
 * no resuelto, etc.) que impide completar la petición.
 */
export class NetworkError extends SmartFetchError {
  /**
   * Construye un NetworkError a partir del error de red original.
   *
   * @param {string} url URL de la petición que falló por problemas de red
   * @param {Error} cause Error original capturado durante el intento de conexión
   */
  constructor(url: string, cause: Error) {
    super(
      `Error de red al intentar conectar con "${url}": ${cause.message}`,
      undefined,
      url
    );
    this.name = "NetworkError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
