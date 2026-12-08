import pandas as pd

# Leer archivo CSV (asegúrate de tener el archivo 'data.csv' en el directorio correcto)
datos = pd.read_csv("data.csv")

# Muestra el tipo de la variable "datos"
print("Tipo de la variable 'datos':", type(datos))

# Para imprimir los datos hay que convertirlos a string
print("\nContenido del archivo CSV como string:")
print(datos.to_string())

# Leer archivo JSON (asegúrate de tener el archivo 'data.json' en el directorio correcto)
jdata = pd.read_json("data.json")

# Imprimir el contenido del archivo JSON como string
print("\nContenido del archivo JSON como string:")
print(jdata.to_string())

# Mostrar los primeros 5 registros del DataFrame
print("\nPrimeros 5 registros del DataFrame JSON:")
print(jdata.head())

# Mostrar los primeros 10 registros del DataFrame
print("\nPrimeros 10 registros del DataFrame JSON:")
print(jdata.head(10))

# Mostrar los últimos 5 registros del DataFrame
print("\nÚltimos 5 registros del DataFrame JSON:")
print(jdata.tail())

# Mostrar los últimos 10 registros del DataFrame
print("\nÚltimos 10 registros del DataFrame JSON:")
print(jdata.tail(10))

# Información sobre el DataFrame JSON
print("\nInformación sobre el DataFrame JSON:")
print(jdata.info())
