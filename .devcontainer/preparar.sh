#!/usr/bin/env bash
# Lo que hay que hacer una vez al crear el puesto: backend y frontal por separado, que
# son dos mundos que no se conocen más que por el contrato.
set -euo pipefail
cd "$(dirname "$0")/../proyecto"

echo "— Backend: herramientas y dependencias"
(cd backend && dotnet tool restore && dotnet restore ApuestasDeportivas.slnx)

echo "— Frontal: dependencias y construcción de los paquetes"
npm ci
npm run build
