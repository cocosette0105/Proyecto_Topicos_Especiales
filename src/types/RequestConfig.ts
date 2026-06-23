import { HttpMethod } from "./SmartFetchConfig";

/**
 * Configuración de una petición HTTP individual.
 * Extiende la configuración global y permite sobreescribirla por petición.
 */
export interface RequestConfig {
  /**
   * Método HTTP de la petición.
   */
  method: HttpMethod;

  /**
   * URL o ruta de la petición. Si es relativa, se combina con baseUrl.
   */
  url: string;

  /**
   * Cabeceras adicionales específicas de esta petición.
   */
  headers?: Record<string, string>;

  /**
   * Cuerpo de la petición. Se serializa automáticamente a JSON.
   */
  body?: unknown;

  /**
   * Parámetros de búsqueda que se agregan como query string a la URL.
   */
  params?: Record<string, string | number | boolean>;

  /**
   * Tiempo máximo de espera en milisegundos para esta petición específica.
   * Sobreescribe el valor global de la instancia.
   */
  timeout?: number;

  /**
   * Número máximo de intentos para esta petición específica.
   * Sobreescribe el valor global de la instancia.
   */
  retries?: number;
}
