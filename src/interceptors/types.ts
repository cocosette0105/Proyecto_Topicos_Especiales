/**
 * Función interceptora que transforma un valor de tipo T y retorna T o una
 * promesa que resuelve a T. Se utiliza tanto para interceptores de petición
 * como de respuesta.
 *
 * @template T Tipo del valor que intercepta y transforma
 */
export type InterceptorFn<T> = (value: T) => T | Promise<T>;

/**
 * Par de funciones que definen un interceptor: una para el flujo exitoso
 * y otra opcional para el flujo de error.
 *
 * @template T Tipo del valor que maneja el interceptor exitoso
 */
export interface Interceptor<T> {
  onFulfilled: InterceptorFn<T>;
  onRejected?: (error: unknown) => unknown;
}
