import { Interceptor, InterceptorFn } from "./types";

/**
 * Gestiona una cadena de interceptores que se aplican secuencialmente
 * sobre un valor dado. Implementa el patrón Chain of Responsibility y
 * permite aplicar aspectos transversales (logging, autenticación, etc.)
 * al flujo de peticiones y respuestas.
 *
 * @template T Tipo del valor sobre el que operan los interceptores
 */
export class InterceptorManager<T> {
  private interceptors: Array<Interceptor<T>>;

  constructor() {
    this.interceptors = [];
  }

  /**
   * Registra un nuevo interceptor al final de la cadena.
   *
   * @param {InterceptorFn<T>} onFulfilled Función ejecutada en el flujo exitoso
   * @param {function} onRejected Función opcional ejecutada en el flujo de error
   *
   * @returns {number} Identificador del interceptor registrado
   */
  public use(
    onFulfilled: InterceptorFn<T>,
    onRejected?: (error: unknown) => unknown
  ): number {
    this.interceptors.push({ onFulfilled, onRejected });
    return this.interceptors.length - 1;
  }

  /**
   * Elimina un interceptor previamente registrado usando su identificador.
   *
   * @param {number} id Identificador del interceptor a eliminar
   */
  public eject(id: number): void {
    if (id >= 0 && id < this.interceptors.length) {
      this.interceptors.splice(id, 1);
    }
  }

  /**
   * Aplica toda la cadena de interceptores sobre un valor inicial,
   * ejecutándolos en orden de registro. Si un interceptor lanza un error
   * y existe un manejador onRejected, este lo captura.
   *
   * @param {T} value Valor inicial sobre el que se aplicará la cadena
   *
   * @returns {Promise<T>} Promesa que resuelve al valor transformado por todos los interceptores
   */
  public async run(value: T): Promise<T> {
    let current: T = value;

    for (const interceptor of this.interceptors) {
      try {
        current = await interceptor.onFulfilled(current);
      } catch (error) {
        if (interceptor.onRejected) {
          const recovered = interceptor.onRejected(error);
          current = recovered as T;
        } else {
          throw error;
        }
      }
    }

    return current;
  }

  /**
   * Devuelve la cantidad de interceptores registrados actualmente.
   *
   * @returns {number} Número de interceptores en la cadena
   */
  public count(): number {
    return this.interceptors.length;
  }
}
