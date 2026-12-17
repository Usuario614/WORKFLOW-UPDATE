# Revisión externa de v0.15.0 — corrección de higiene

Se contrastó el informe con los archivos y las conexiones disponibles. Supabase seguía INACTIVE en esta comprobación. La CI remota exitosa y sus límites están documentados en ESTADO-FINAL.md; no se presume protección obligatoria.

Corrección aplicada: excluir /sales/, /operator/ y /data-room/ del repositorio público, conservándolos en el ZIP privado del vendedor. Retirar archivos de la revisión visible no borra su historial; no se reescribió la historia compartida. Nunca hubo una clave privada de licencias ni service-role en esos archivos publicados.

El nombre y domicilio siguen en páginas legales porque el vendedor los proporcionó para esa publicación. El alias de cobro es una instrucción pública, no una credencial bancaria. .env.example tiene nombre y alias, pero no domicilio, CBU, cuenta, CUIL o secretos. La exclusión de una carpeta no vuelve privados los datos que se muestran intencionalmente en Terms.

Un link de pago para Sprint no activa por sí solo Agency recurrente: se necesitan un producto/precio de suscripción y eventos firmados del proveedor, asociados de forma segura al usuario. El receptor manual-billing existente recibe eventos del operador; no debe conectarse directamente a un PSP como si verificara sus firmas.

La evaluación legal/comercial incluida es documentación del producto, no una auditoría jurídica independiente ni certificación. El data room no contiene tracción verificada. Las pruebas grandes siguen siendo sintéticas y no reemplazan un flujo real de cliente.
