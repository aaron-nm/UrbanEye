# Usar la imagen oficial de Python
FROM python:3.11

# Establecer el directorio de trabajo
WORKDIR /app

# Copiar el código del proyecto al contenedor
COPY . .

RUN apt-get update && apt-get install -y curl build-essential && \
    curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y && \
    echo 'export PATH="$HOME/.cargo/bin:$PATH"' >> ~/.bashrc && \
    export PATH="$HOME/.cargo/bin:$PATH"

# Instalar dependencias
RUN pip install -r requirements.txt

# Ejecutar migraciones y correr el servidor