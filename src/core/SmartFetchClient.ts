import { SmartFetchConfig } from "../types/SmartFetchConfig";
import { RequestConfig } from "../types/RequestConfig";
import { SmartFetchResponse } from "../types/SmartFetchResponse";
import { InterceptorManager } from "../interceptors/InterceptorManager";
import { executeRequest } from "./RequestExecutor";
import { executeWithRetry } from "./RetryHandler";
import { mergeConfig } from "../utils/mergeConfig";

/**
 * Opciones simplificadas para peticiones donde el método y la URL
 * son conocidos de antemano (GET, DELETE).
 */
export type SimpleRequestOptions = Omit<RequestConfig, "method" | "url">;

/**
 * Opciones para peticiones que envían un cuerpo (POST, PUT, PATCH).
 */
export type BodyRequestOptions = Omit<RequestConfig, "method" | "url">;

/**
 * Cliente HTTP principal de SmartFetch. Implementa los patrones Singleton
 * y Builder para permitir tanto una instancia global compartida como instancias
 * independientes con configuraciones distintas.
 *
 * Incluye soporte para interceptores de petición y respuesta siguiendo
 * el principio de Programación Orientada a Aspectos.
 */
export class SmartFetchClient {
  private static instance: SmartFetchClient;

  private readonly config: SmartFetchConfig;

  /**
   * Interceptores aplicados a la configuración de cada petición antes de enviarla.
   */
  public readonly requestInterceptors: InterceptorManager<RequestConfig>;

  /**
   * Interceptores aplicados a la respuesta recibida antes de devolverla al llamador.
   */
  public readonly responseInterceptors: InterceptorManager<
    SmartFetchResponse<unknown>
  >;

  /**
   * Construye una instancia de SmartFetchClient con la configuración proporcionada.
   *
   * @param {SmartFetchConfig} config Configuración global del cliente
   */
  constructor(config: SmartFetchConfig = {}) {
    this.config = {
      retries: 1,
      ...config,
    };
    this.requestInterceptors = new InterceptorManager<RequestConfig>();
    this.responseInterceptors = new InterceptorManager<
      SmartFetchResponse<unknown>
    >();
  }

  /**
   * Retorna la instancia global compartida del cliente. Si no existe,
   * la crea con la configuración proporcionada (patrón Singleton).
   *
   * @param {SmartFetchConfig} config Configuración a usar solo en la primera creación
   *
   * @returns {SmartFetchClient} Instancia global del cliente
   */
  public static getInstance(config?: SmartFetchConfig): SmartFetchClient {
    if (!SmartFetchClient.instance) {
      SmartFetchClient.instance = new SmartFetchClient(config);
    }
    return SmartFetchClient.instance;
  }

  /**
   * Crea y retorna una nueva instancia independiente del cliente con la
   * configuración proporcionada (patrón Builder/Factory).
   *
   * @param {SmartFetchConfig} config Configuración de la nueva instancia
   *
   * @returns {SmartFetchClient} Nueva instancia configurada del cliente
   */
  public static create(config: SmartFetchConfig = {}): SmartFetchClient {
    return new SmartFetchClient(config);
  }

  /**
   * Método interno que ejecuta una petición aplicando interceptores y reintentos.
   * Es el punto central por donde pasan todas las peticiones antes de ser enviadas.
   *
   * @param {RequestConfig} requestConfig Configuración de la petición a ejecutar
   *
   * @returns {Promise<SmartFetchResponse<T>>} Promesa con la respuesta normalizada
   */
  private async request<T>(
    requestConfig: RequestConfig
  ): Promise<SmartFetchResponse<T>> {
    const merged = mergeConfig(this.config, requestConfig);

    const interceptedRequest = await this.requestInterceptors.run(merged);

    const maxAttempts = interceptedRequest.retries ?? 1;

    const response = await executeWithRetry(
      () => executeRequest<T>(interceptedRequest, this.config.baseUrl),
      maxAttempts
    );

    const interceptedResponse = await this.responseInterceptors.run(
      response as SmartFetchResponse<unknown>
    );

    return interceptedResponse as SmartFetchResponse<T>;
  }

  /**
   * Realiza una petición HTTP GET.
   *
   * @param {string} url URL o ruta del recurso a obtener
   * @param {SimpleRequestOptions} options Opciones adicionales de la petición
   *
   * @returns {Promise<SmartFetchResponse<T>>} Promesa con la respuesta de la petición
   */
  public get<T = unknown>(
    url: string,
    options: SimpleRequestOptions = {}
  ): Promise<SmartFetchResponse<T>> {
    return this.request<T>({ ...options, method: "GET", url });
  }

  /**
   * Realiza una petición HTTP POST enviando un cuerpo en formato JSON.
   *
   * @param {string} url URL o ruta del recurso destino
   * @param {unknown} body Datos a enviar en el cuerpo de la petición
   * @param {BodyRequestOptions} options Opciones adicionales de la petición
   *
   * @returns {Promise<SmartFetchResponse<T>>} Promesa con la respuesta de la petición
   */
  public post<T = unknown>(
    url: string,
    body?: unknown,
    options: BodyRequestOptions = {}
  ): Promise<SmartFetchResponse<T>> {
    return this.request<T>({ ...options, method: "POST", url, body });
  }

  /**
   * Realiza una petición HTTP PUT para reemplazar completamente un recurso.
   *
   * @param {string} url URL o ruta del recurso a reemplazar
   * @param {unknown} body Datos completos del recurso a enviar
   * @param {BodyRequestOptions} options Opciones adicionales de la petición
   *
   * @returns {Promise<SmartFetchResponse<T>>} Promesa con la respuesta de la petición
   */
  public put<T = unknown>(
    url: string,
    body?: unknown,
    options: BodyRequestOptions = {}
  ): Promise<SmartFetchResponse<T>> {
    return this.request<T>({ ...options, method: "PUT", url, body });
  }

  /**
   * Realiza una petición HTTP PATCH para actualizar parcialmente un recurso.
   *
   * @param {string} url URL o ruta del recurso a actualizar
   * @param {unknown} body Datos parciales del recurso a actualizar
   * @param {BodyRequestOptions} options Opciones adicionales de la petición
   *
   * @returns {Promise<SmartFetchResponse<T>>} Promesa con la respuesta de la petición
   */
  public patch<T = unknown>(
    url: string,
    body?: unknown,
    options: BodyRequestOptions = {}
  ): Promise<SmartFetchResponse<T>> {
    return this.request<T>({ ...options, method: "PATCH", url, body });
  }

  /**
   * Realiza una petición HTTP DELETE para eliminar un recurso.
   *
   * @param {string} url URL o ruta del recurso a eliminar
   * @param {SimpleRequestOptions} options Opciones adicionales de la petición
   *
   * @returns {Promise<SmartFetchResponse<T>>} Promesa con la respuesta de la petición
   */
  public delete<T = unknown>(
    url: string,
    options: SimpleRequestOptions = {}
  ): Promise<SmartFetchResponse<T>> {
    return this.request<T>({ ...options, method: "DELETE", url });
  }
}
