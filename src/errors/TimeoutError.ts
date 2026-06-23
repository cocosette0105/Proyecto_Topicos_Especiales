import { SmartFetchError } from "./SmartFetchError";

/**
 * Error lanzado cuando una petición supera el tiempo máximo de espera
 * configurado. La petición se cancela automáticamente mediante AbortController.
 */
export class TimeoutError extends SmartFetchError {
  /**
   * Tiempo de espera en milisegundos que fue superado.
   */
  public readonly timeoutMs: number;

  /**
   * Construye un TimeoutError con la URL y el tiempo de espera que se superó.
   *
   * @param {string} url URL de la petición que excedió el timeout
   * @param {number} timeoutMs Límite de tiempo en milisegundos configurado
   */
  constructor(url: string, timeoutMs: number) {
    super(
      `La petición a "${url}" fue cancelada por exceder el tiempo límite de ${timeoutMs}ms`,
      undefined,
      url
    );
    this.name = "TimeoutError";
    this.timeoutMs = timeoutMs;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
