# Usamos una imagen base oficial de Python
FROM python:3.9-slim

# Establecemos el directorio de trabajo dentro del contenedor
WORKDIR /app

# Copiamos los archivos necesarios a la carpeta de trabajo
COPY . /app

# Instalamos las dependencias necesarias desde el archivo requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Exponemos el puerto donde la aplicación Flask estará escuchando
EXPOSE 5100

# Comando para ejecutar la aplicación Flask
CMD ["python", "app.py"]
