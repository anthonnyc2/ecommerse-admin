/**
 * CENTRAL DE MENSAJES (Fuente única de verdad)
 *
 * Este archivo centraliza todas las cadenas de texto del sistema para
 * facilitar la mantenibilidad, consistencia y futuros cambios de idioma.
 */
export const MESSAGES = {
  ERRORS: {
    // Clientes
    DUPLICATE_CUSTOMER: "Ya existe un cliente con este número de teléfono o correo electrónico.",
    CUSTOMER_NOT_FOUND: "El cliente solicitado no ha sido encontrado.",

    // Ventas
    SALE_NOT_FOUND: "La venta solicitada no ha sido encontrada.",
    SALE_CREATE_FAILED: "No se pudo crear la venta por un error interno.",
    SALE_ITEMS_FAILED: "Venta creada pero ocurrió un error al registrar los productos asociados.",
    SALE_PAYMENTS_FAILED: "Venta registrada pero hubo un error al aplicar los pagos iniciales.",
    SALE_CANCEL_FAILED: "Error al intentar cancelar la venta.",
    SALE_CUSTOMER_UPDATE_FAILED: "No se pudo actualizar el cliente asociado a la venta.",

    // Generales
    DB_FETCH_ERROR: "Error al intentar consultar los datos de la base de datos.",
    VARIANT_COST_FAILED: "Error al intentar obtener los costos históricos de los productos.",
    UNKNOWN: "Error desconocido",
    PO_REQUIRED_ITEMS: "Debes agregar al menos un producto al pedido.",
    CSV_IMPORT_FAILED: "Error desconocido al importar.",
  },

  SUCCESS: {
    CUSTOMER_CREATED: "Cliente registrado con éxito.",
    CUSTOMER_UPDATED: "Datos del cliente actualizados correctamente.",
    SALE_CREATED: "Venta registrada exitosamente.",
    SALE_CANCELLED: "Venta cancelada y stock restaurado con éxito.",
    PAYMENT_REGISTERED: "Pago registrado correctamente.",
  },

  VALIDATIONS: {
    REQUIRED_FIELD: "Este campo es obligatorio.",
    INVALID_EMAIL: "El formato de correo electrónico no es válido.",
    RATE_REQUIRED: "La tasa de cambio es requerida.",
    RATE_INVALID: "La tasa de cambio es obligatoria y debe ser mayor a 0.",
    COST_REQUIRED: "Todos los productos deben tener un costo en euros mayor a 0.",
  },
};
