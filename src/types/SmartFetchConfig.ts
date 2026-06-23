/**
 * Métodos HTTP soportados por SmartFetch.
 */
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * Configuración global del cliente SmartFetch.
 * Se aplica a todas las peticiones realizadas por la instancia.
 */
export interface SmartFetchConfig {
  /**
   * URL base que se antepone a todas las rutas relativas.
   */
  baseUrl?: string;

  /**
   * Tiempo máximo de espera en milisegundos antes de cancelar la petición.
   * Por defecto no hay timeout.
   */
  timeout?: number;

  /**
   * Número máximo de intentos en caso de error de servidor (5xx) o de red.
   * Por defecto es 1 (un solo intento, sin reintentos).
   */
  retries?: number;

  /**
   * Cabeceras HTTP que se incluyen en cada petición.
   */
  headers?: Record<string, string>;
}
