import { SmartFetchError } from "../errors/SmartFetchError";

/**
 * Determina si un error es candidato para ser reintentado. Se reintenta
 * cuando el fallo es un error de servidor (5xx) o un error de red.
 *
 * @param {unknown} error El error capturado durante la petición
 *
 * @returns {boolean} Verdadero si la petición debe reintentarse
 */
function isRetryable(error: unknown): boolean {
  if (error instanceof SmartFetchError) {
    if (error.statusCode !== undefined) {
      return error.statusCode >= 500;
    }
    return true;
  }

  if (error instanceof TypeError) {
    return true;
  }

  return false;
}

/**
 * Ejecuta una función de petición con soporte para reintentos automáticos
 * cuando ocurren errores de servidor (5xx) o de red. Implementa el patrón
 * Strategy para la lógica de reintentos.
 *
 * @param {function} requestFn Función que realiza la petición y devuelve una promesa
 * @param {number} maxAttempts Número máximo de intentos permitidos (mínimo 1)
 *
 * @returns {Promise<T>} Promesa que resuelve con el resultado si algún intento tiene éxito
 */
export async function executeWithRetry<T>(
  requestFn: () => Promise<T>,
  maxAttempts: number
): Promise<T> {
  const attempts = Math.max(1, maxAttempts);
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await requestFn();
    } catch (error) {
      lastError = error;

      const isLastAttempt = attempt === attempts;

      if (isLastAttempt || !isRetryable(error)) {
        throw error;
      }
    }
  }

  throw lastError;
}
