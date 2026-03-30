#!/bin/bash

# Script interactivo de lanzamiento para Raquel Boutique admin-rb
# Este script ayuda a manejar la versión del proyecto de forma ordenada.

echo "🚀 Iniciando proceso de lanzamiento..."

# Preguntar al usuario qué tipo de actualización desea
echo ""
echo "Selecciona el tipo de actualización de versión:"
echo " [p] Patch (1.0.x) - Correcciones de errores"
echo " [m] Minor (1.x.0) - Nuevas funcionalidades compatibles"
echo " [M] Major (x.0.0) - Cambios disruptivos o rediseño total"
echo " [n] Ninguna - Solo hacer push"
echo ""

read -p "Tu elección [p/m/M/n]: " choice

case "$choice" in
  p|P)
    echo "📦 Actualizando versión Patch..."
    npm version patch
    ;;
  m|)
    echo "📦 Actualizando versión Minor..."
    npm version minor
    ;;
  M|)
    echo "📦 Actualizando versión Major..."
    npm version major
    ;;
  n|N)
    echo "⏭️  Saltando actualización de versión..."
    ;;
  *)
    echo "❌ Opción no válida. Cancelando."
    exit 1
    ;;
esac

# Empujar cambios y tags
echo "📤 Subiendo cambios y etiquetas a Git..."
git push --follow-tags

if [ $? -eq 0 ]; then
  echo "✅ ¡Lanzamiento completado con éxito!"
else
  echo "❌ Error al subir los cambios. Revisa tu conexión u otros problemas de Git."
  exit 1
fi
