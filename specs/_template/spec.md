# Ejemplo ilustrativo — reemplazar o eliminar

> **Muestra didáctica, no requisito de producto.** Antes de usar el starter, sustituye este ejemplo por una necesidad real o elimina toda la carpeta. No presupone lenguaje, framework ni interfaz.

## Necesidad

Una persona necesita registrar un elemento con una etiqueta y consultar los elementos que ha registrado en esta sesión.

## Alcance

- Registrar una etiqueta no vacía.
- Consultar las etiquetas registradas durante la sesión actual.

## Requisitos funcionales y criterios de aceptación

- **RF-1:** Al registrar una etiqueta no vacía, el sistema la incluye en la lista de la sesión. **Evidencia:** demostración o prueba apropiada confirma registro y consulta del mismo valor.
- **RF-2:** Al intentar registrar una etiqueta vacía o compuesta solo por espacios, el sistema no la añade. **Evidencia:** comprobar el rechazo y que la lista permanece sin ese elemento.
- **RF-3:** La consulta devuelve los elementos registrados en la sesión actual, sin afirmar persistencia entre sesiones. **Evidencia:** comprobar el conjunto devuelto tras registrar más de un elemento.

## Fuera de alcance

- Persistencia entre sesiones, usuarios, autenticación, interfaz gráfica, almacenamiento concreto y cualquier implementación tecnológica.
- Este ejemplo no está aprobado para implementación ni representa una decisión de producto.
