import { SmartFetchClient, SmartFetchError, TimeoutError } from "./src/index";

interface Usuario {
  id: number;
  name: string;
  email: string;
}

interface NuevoUsuario {
  name: string;
  email: string;
}

/**
 * Ejemplo de creación de un cliente con configuración global.
 * Todos los métodos de esta instancia heredarán estas opciones.
 */
const cliente = SmartFetchClient.create({
  baseUrl: "https://jsonplaceholder.typicode.com",
  timeout: 5000,
  retries: 3,
  headers: {
    "X-App-Name": "SmartFetch-Example",
  },
});

/**
 * Ejemplo de interceptor de petición.
 * Se podría utilizar para agregar tokens de autenticación dinámicamente.
 */
cliente.requestInterceptors.use((config) => {
  console.log(`Enviando petición ${config.method} a: ${config.url}`);
  return config;
});

/**
 * Ejemplo de interceptor de respuesta.
 * Permite transformar o registrar cada respuesta recibida.
 */
cliente.responseInterceptors.use((respuesta) => {
  console.log(`Respuesta recibida con estado: ${respuesta.status}`);
  return respuesta;
});

/**
 * Ejemplo de uso con async/await.
 * Obtiene una lista de usuarios y crea uno nuevo.
 */
async function ejemploConAsyncAwait(): Promise<void> {
  console.log("\n--- Ejemplo con async/await ---\n");

  try {
    const respuestaLista = await cliente.get<Usuario[]>("/users", {
      params: { _limit: 3 },
    });
    console.log("Usuarios obtenidos:", respuestaLista.data.length);
    console.log("Primer usuario:", respuestaLista.data[0]);

    const nuevoUsuario: NuevoUsuario = {
      name: "Carlos López",
      email: "carlos.lopez@ejemplo.com",
    };

    const respuestaCreacion = await cliente.post<Usuario>(
      "/users",
      nuevoUsuario
    );
    console.log(
      "Usuario creado con ID:",
      respuestaCreacion.data.id,
      "y estado:",
      respuestaCreacion.status
    );

    const respuestaActualizacion = await cliente.put<Usuario>("/users/1", {
      name: "Carlos López Actualizado",
      email: "actualizado@ejemplo.com",
    });
    console.log("Usuario actualizado:", respuestaActualizacion.data.name);

    const respuestaParcial = await cliente.patch<Usuario>("/users/1", {
      name: "Solo nombre actualizado",
    });
    console.log("Nombre actualizado:", respuestaParcial.data.name);

    const respuestaEliminacion = await cliente.delete("/users/1");
    console.log("Usuario eliminado. Estado:", respuestaEliminacion.status);
  } catch (error) {
    if (error instanceof TimeoutError) {
      console.error(`La petición tardó más de ${error.timeoutMs}ms`);
    } else if (error instanceof SmartFetchError) {
      console.error(`Error HTTP ${error.statusCode}: ${error.message}`);
    } else {
      console.error("Error desconocido:", error);
    }
  }
}

/**
 * Ejemplo de uso con promesas encadenadas (.then/.catch).
 */
function ejemploConPromesas(): void {
  console.log("\n--- Ejemplo con promesas (.then/.catch) ---\n");

  cliente
    .get<Usuario>("/users/1")
    .then((respuesta) => {
      console.log("Usuario encontrado:", respuesta.data.name);
      return cliente.patch<Usuario>("/users/1", { name: "Modificado" });
    })
    .then((respuesta) => {
      console.log("Nombre modificado a:", respuesta.data.name);
    })
    .catch((error) => {
      if (error instanceof SmartFetchError) {
        console.error(`Error en la cadena de promesas: ${error.message}`);
      }
    });
}

/**
 * Ejemplo de la instancia global compartida (patrón Singleton).
 */
function ejemploSingleton(): void {
  console.log("\n--- Ejemplo con Singleton ---\n");

  const instanciaA = SmartFetchClient.getInstance({
    baseUrl: "https://jsonplaceholder.typicode.com",
  });

  const instanciaB = SmartFetchClient.getInstance();

  console.log("¿Son la misma instancia?", instanciaA === instanciaB);
}

ejemploConAsyncAwait();
ejemploConPromesas();
ejemploSingleton();
