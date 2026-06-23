/**
 * Error base de SmartFetch. Todos los errores específicos de la librería
 * heredan de esta clase para permitir su identificación con instanceof.
 */
export class SmartFetchError extends Error {
  /**
   * Código de estado HTTP asociado al error, si aplica.
   */
  public readonly statusCode?: number;

  /**
   * URL de la petición que generó el error.
   */
  public readonly url?: string;

  /**
   * Construye un SmartFetchError con mensaje, código de estado y URL opcionales.
   *
   * @param {string} message Mensaje descriptivo del error
   * @param {number} statusCode Código de estado HTTP asociado
   * @param {string} url URL de la petición que falló
   */
  constructor(message: string, statusCode?: number, url?: string) {
    super(message);
    this.name = "SmartFetchError";
    this.statusCode = statusCode;
    this.url = url;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
