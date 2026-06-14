# Guía de Testing: Mantenimiento y Calidad

Esta guía explica cómo asegurar que el código del proyecto siga funcionando correctamente a medida que crece, utilizando pruebas unitarias con **Vitest**.

---

## 1. ¿Qué es una Prueba Unitaria?

Es un pequeño fragmento de código que verifica si **una sola función** (normalmente un Caso de Uso) hace lo que debería. Se llama "unitaria" porque se aísla de todo lo demás (base de datos, internet, UI).

## 2. Anatomía de una Prueba (Patrón AAA)

Todas nuestras pruebas siguen este orden:

- **Arrange (Preparar)**: Creamos los datos necesarios (objetos, parámetros).
- **Act (Actuar)**: Ejecutamos el Caso de Uso que queremos probar.
- **Assert (Asegurar)**: Verificamos si el resultado es el esperado (ej: que se haya restado el balance correcto).

## 3. ¿Qué es un Mock?

Imagina que quieres probar `RegisterExpense`, pero no quieres que escriba realmente en Supabase en cada prueba.
Un **Mock** es un "doble" de riesgo: un objeto que finge ser el repositorio real pero no hace nada real, permitiéndonos verificar si el Caso de Uso llamó a la base de datos con los datos correctos.

## 4. Vitest: Nuestro motor de pruebas

Es la herramienta que usamos para ejecutar el código de prueba.

- **Archivos**: Busca archivos que terminan en `.test.ts`.
- **Ejecución**: Compara la salida real con la esperada y genera un reporte Verde (pasa) o Rojo (falla).

---

## 🚀 Cómo ejecutar las pruebas

Para correr todas las pruebas del proyecto:

```bash
npm test
```

Para correr las pruebas en modo "watch" (se recargan al guardar cambios):

```bash
npm run test:watch
```
