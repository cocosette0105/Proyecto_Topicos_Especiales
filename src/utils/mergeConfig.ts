import { SmartFetchConfig } from "../types/SmartFetchConfig";
import { RequestConfig } from "../types/RequestConfig";

/**
 * Combina la configuración global del cliente con la configuración
 * específica de una petición. Los valores de la petición tienen prioridad.
 *
 * @param {SmartFetchConfig} globalConfig Configuración base del cliente
 * @param {RequestConfig} requestConfig Configuración específica de la petición
 *
 * @returns {RequestConfig} Configuración final resultante de la combinación
 */
export function mergeConfig(
  globalConfig: SmartFetchConfig,
  requestConfig: RequestConfig
): RequestConfig {
  const mergedHeaders: Record<string, string> = {
    ...(globalConfig.headers ?? {}),
    ...(requestConfig.headers ?? {}),
  };

  return {
    ...requestConfig,
    headers: mergedHeaders,
    timeout: requestConfig.timeout ?? globalConfig.timeout,
    retries: requestConfig.retries ?? globalConfig.retries,
  };
}

/**
 * Construye la URL final de la petición combinando la baseUrl con la ruta
 * y los parámetros de búsqueda opcionales.
 *
 * @param {string} url URL o ruta de la petición
 * @param {string} baseUrl URL base del cliente
 * @param {Record<string, string | number | boolean>} params Parámetros de query string
 *
 * @returns {string} URL completa lista para ser usada en fetch
 */
export function buildUrl(
  url: string,
  baseUrl?: string,
  params?: Record<string, string | number | boolean>
): string {
  let fullUrl = url;

  if (baseUrl && !url.startsWith("http://") && !url.startsWith("https://")) {
    const base = baseUrl.replace(/\/$/, "");
    const path = url.startsWith("/") ? url : `/${url}`;
    fullUrl = `${base}${path}`;
  }

  if (params && Object.keys(params).length > 0) {
    const queryString = new URLSearchParams(
      Object.entries(params).map(([key, value]) => [key, String(value)])
    ).toString();
    fullUrl = `${fullUrl}?${queryString}`;
  }

  return fullUrl;
}
