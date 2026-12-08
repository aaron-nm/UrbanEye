FROM python:3.10-slim

# Variables de entorno
ENV PYTHONUNBUFFERED=1

# Instala dependencias necesarias del sistema
RUN apt-get update && apt-get install -y \
    build-essential \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgl1 \
    && rm -rf /var/lib/apt/lists/*

# Establece el directorio de trabajo
WORKDIR /app

# Copia el contenido de la aplicación
COPY . /app

# Instala dependencias de Python
RUN pip install --upgrade pip && pip install --no-cache-dir -r requirements.txt

# Expone el puerto para el servidor Flask
EXPOSE 5000

# Comando por defecto
CMD ["python", "deteccion_personas.py"]
