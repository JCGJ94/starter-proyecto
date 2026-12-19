# Ejemplo ilustrativo — plan pendiente de aprobación

> **Muestra didáctica únicamente.** No es una decisión técnica real. Reemplázala o elimina este archivo junto con el resto del ejemplo. La persona responsable debe aprobar explícitamente la spec y este plan antes de implementar.

## Enfoque propuesto

Mantener una colección de etiquetas válida durante una sesión y ofrecer operaciones observables de registro y consulta. La estructura y ubicación de esa colección se decidirán al conocer el stack real; este documento no elige lenguaje, framework ni mecanismo de almacenamiento.

## Pasos propuestos

1. Confirmar requisitos, límites de sesión y comportamiento de espacios en blanco.
2. Elegir estructura de implementación conforme a la constitución y arquitectura existentes; anotar archivos concretos antes de cambiar código.
3. Implementar registro y consulta, rechazando etiquetas vacías.
4. Validar cada RF mediante pruebas disponibles o comprobación equivalente y registrar evidencia en `tasks.md`.

## Decisiones por confirmar

- ¿Cómo se delimita el fin de una sesión en el producto real?
- ¿Se conservan espacios iniciales/finales o se normalizan las etiquetas?
- ¿Qué pruebas, comandos y rutas utiliza el proyecto real?

## Riesgos

Sin stack ni definición de sesión, una implementación concreta sería una suposición. Resolver estas preguntas en el contexto real antes de proponer aprobación.
