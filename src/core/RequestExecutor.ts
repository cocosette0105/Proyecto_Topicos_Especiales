import { RequestConfig } from "../types/RequestConfig";
import { SmartFetchResponse } from "../types/SmartFetchResponse";
import { SmartFetchError } from "../errors/SmartFetchError";
import { TimeoutError } from "../errors/TimeoutError";
import { NetworkError } from "../errors/NetworkError";
import { buildUrl } from "../utils/mergeConfig";

/**
 * Deserializa el cuerpo de la respuesta HTTP intentando parsear JSON
 * primero, y retornando texto plano si no es JSON válido.
 *
 * @param {Response} response Respuesta HTTP nativa de fetch
 *
 * @returns {Promise<unknown>} Cuerpo deserializado como objeto o como texto
 */
async function parseResponseBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  return response.text();
}

/**
 * Ejecuta una petición HTTP usando la API nativa fetch con soporte para
 * timeout mediante AbortController. Normaliza la respuesta en un objeto
 * SmartFetchResponse y lanza errores tipados ante fallos de servidor o de red.
 *
 * @param {RequestConfig} config Configuración completa de la petición a ejecutar
 * @param {string} baseUrl URL base del cliente para resolver rutas relativas
 *
 * @returns {Promise<SmartFetchResponse<T>>} Promesa que resuelve con la respuesta normalizada
 */
export async function executeRequest<T>(
  config: RequestConfig,
  baseUrl?: string
): Promise<SmartFetchResponse<T>> {
  const url = buildUrl(config.url, baseUrl, config.params);

  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  if (config.timeout !== undefined && config.timeout > 0) {
    timeoutId = setTimeout(() => {
      controller.abort();
    }, config.timeout);
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(config.headers ?? {}),
  };

  const fetchOptions: RequestInit = {
    method: config.method,
    headers,
    signal: controller.signal,
  };

  if (config.body !== undefined && config.method !== "GET") {
    fetchOptions.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(url, fetchOptions);

    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }

    const data = await parseResponseBody(response);

    if (!response.ok) {
      throw new SmartFetchError(
        `La petición falló con estado ${response.status}: ${response.statusText}`,
        response.status,
        url
      );
    }

    return {
      data: data as T,
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      url: response.url,
    };
  } catch (error) {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }

    if (error instanceof SmartFetchError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new TimeoutError(url, config.timeout ?? 0);
    }

    if (error instanceof TypeError) {
      throw new NetworkError(url, error);
    }

    throw new SmartFetchError(
      `Error inesperado al realizar la petición a "${url}"`,
      undefined,
      url
    );
  }
}
