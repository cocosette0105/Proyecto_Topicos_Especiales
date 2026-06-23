# SmartFetch

Wrapper avanzado sobre la API nativa `fetch` de JavaScript. Proporciona una interfaz limpia, resiliente y altamente configurable para realizar peticiones HTTP en proyectos TypeScript y JavaScript, sin depender de librerías externas en tiempo de ejecución.

## Características

- **Timeout configurable** — las peticiones se cancelan automáticamente si superan el límite de tiempo
- **Reintentos automáticos** — reintenta ante errores de servidor (5xx) o de red
- **Métodos HTTP completos** — `GET`, `POST`, `PUT`, `PATCH` y `DELETE`
- **Interceptores de petición y respuesta** — aplica lógica transversal como autenticación o logging
- **Errores tipados** — `SmartFetchError`, `TimeoutError` y `NetworkError` para un manejo preciso
- **Compatible con `async/await` y promesas** — úsalo como prefieras
- **Patrón Singleton y Builder** — instancia global o instancias independientes según la necesidad
- **Sin dependencias en producción** — solo usa `fetch` nativo

---

## Instalación

```bash
npm install smartfetch-client
```

> Requiere Node.js 18 o superior, o un entorno de navegador moderno con soporte para la API `fetch`.

---

## Integración en un proyecto

### TypeScript

```typescript
import { SmartFetchClient } from "smartfetch-client";

const cliente = SmartFetchClient.create({
  baseUrl: "https://api.tuservicio.com",
  timeout: 5000,
  retries: 3,
});
```

### JavaScript (CommonJS)

```javascript
const { SmartFetchClient } = require("smartfetch-client");

const cliente = SmartFetchClient.create({
  baseUrl: "https://api.tuservicio.com",
});
```

---

## Uso

### Petición GET

```typescript
const respuesta = await cliente.get<Usuario[]>("/usuarios");
console.log(respuesta.data);
console.log(respuesta.status);
```

Con parámetros de búsqueda:

```typescript
const respuesta = await cliente.get<Usuario[]>("/usuarios", {
  params: { pagina: 1, limite: 20 },
});
```

### Petición POST

```typescript
const respuesta = await cliente.post<Usuario>("/usuarios", {
  nombre: "Ana García",
  email: "ana@ejemplo.com",
});

console.log(respuesta.data.id);
```

### Petición PUT

```typescript
const respuesta = await cliente.put<Usuario>("/usuarios/1", {
  nombre: "Ana García Actualizada",
  email: "ana.nueva@ejemplo.com",
});
```

### Petición PATCH

```typescript
const respuesta = await cliente.patch<Usuario>("/usuarios/1", {
  nombre: "Solo el nombre",
});
```

### Petición DELETE

```typescript
const respuesta = await cliente.delete("/usuarios/1");
console.log(respuesta.status);
```

---

## Configuración

La configuración puede aplicarse de forma global al crear el cliente, o de forma individual en cada petición.

| Opción     | Tipo     | Descripción                                           | Por defecto  |
|------------|----------|-------------------------------------------------------|--------------|
| `baseUrl`  | `string` | URL base que se antepone a todas las rutas relativas  | —            |
| `timeout`  | `number` | Tiempo máximo de espera en milisegundos               | Sin límite   |
| `retries`  | `number` | Número máximo de intentos ante errores reintentables  | `1`          |
| `headers`  | `object` | Cabeceras HTTP incluidas en cada petición             | —            |

### Sobreescribir configuración por petición

```typescript
const respuesta = await cliente.get("/datos-criticos", {
  timeout: 10000,
  retries: 5,
  headers: { "X-Priority": "high" },
});
```

---

## Interceptores

Los interceptores permiten transformar peticiones y respuestas de forma centralizada.

### Interceptor de petición

```typescript
cliente.requestInterceptors.use((config) => {
  return {
    ...config,
    headers: {
      ...config.headers,
      Authorization: `Bearer ${obtenerToken()}`,
    },
  };
});
```

### Interceptor de respuesta

```typescript
cliente.responseInterceptors.use((respuesta) => {
  console.log(`[${respuesta.status}] ${respuesta.url}`);
  return respuesta;
});
```

### Eliminar un interceptor

```typescript
const id = cliente.requestInterceptors.use((config) => config);
cliente.requestInterceptors.eject(id);
```

---

## Manejo de errores

SmartFetch lanza errores tipados que pueden identificarse con `instanceof`.

```typescript
import {
  SmartFetchClient,
  SmartFetchError,
  TimeoutError,
  NetworkError,
} from "smartfetch-client";

try {
  const respuesta = await cliente.get("/usuarios");
} catch (error) {
  if (error instanceof TimeoutError) {
    console.error(`Tiempo de espera superado: ${error.timeoutMs}ms`);
  } else if (error instanceof NetworkError) {
    console.error("Sin conexión a internet:", error.message);
  } else if (error instanceof SmartFetchError) {
    console.error(`Error HTTP ${error.statusCode}: ${error.message}`);
  }
}
```

---

## Uso con promesas

SmartFetch es totalmente compatible con `.then()` y `.catch()`.

```typescript
cliente
  .get<Usuario[]>("/usuarios")
  .then((respuesta) => {
    console.log("Total de usuarios:", respuesta.data.length);
  })
  .catch((error) => {
    console.error("Error:", error.message);
  });
```

---

## Patrón Singleton

Para compartir una única instancia del cliente en toda la aplicación:

```typescript
const cliente = SmartFetchClient.getInstance({
  baseUrl: "https://api.tuservicio.com",
  timeout: 8000,
});

const mismaInstancia = SmartFetchClient.getInstance();
console.log(cliente === mismaInstancia);
```

---

## Pruebas

```bash
# Ejecutar todas las pruebas
npm test

# Solo pruebas unitarias
npm run test:unit

# Solo pruebas de integración
npm run test:integration

# Reporte de cobertura
npm run test:coverage
```

---

## Construcción

```bash
npm run build
```

Los archivos compilados se generan en el directorio `dist/`.

---

## Licencia

MIT
