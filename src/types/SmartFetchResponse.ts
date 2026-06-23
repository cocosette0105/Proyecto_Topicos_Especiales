/**
 * Respuesta normalizada devuelta por SmartFetch en todas las peticiones exitosas.
 *
 * @template T Tipo del cuerpo de la respuesta deserializado.
 */
export interface SmartFetchResponse<T = unknown> {
  /**
   * Datos deserializados del cuerpo de la respuesta.
   */
  data: T;

  /**
   * Código de estado HTTP de la respuesta.
   */
  status: number;

  /**
   * Texto del estado HTTP (por ejemplo "OK", "Created").
   */
  statusText: string;

  /**
   * Cabeceras de la respuesta HTTP.
   */
  headers: Headers;

  /**
   * URL final de la petición, incluidos posibles redireccionamientos.
   */
  url: string;
}
