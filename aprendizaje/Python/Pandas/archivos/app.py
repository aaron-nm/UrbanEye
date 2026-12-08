import pandas as pd

# Crear una Serie a partir de una lista
a = [1, 7, 2]
# La serie se crea a partir de la lista 'a', con índices personalizados.
serie = pd.Series(a, index=['x', 'y', 'z'])
print("Serie con índices personalizados:")
print(serie)
print("Valor en índice 'y':", serie['y'])

# Crear un DataFrame a partir de un diccionario
data = {'Nombre': ['Ana', 'Luis', 'Pedro'],
        'Edad': [23, 34, 45]}
personas = pd.DataFrame(data)
print("\nDataFrame de personas:")
print(personas)

# Leer archivo CSV (asegúrate de tener el archivo 'data.csv' en el directorio correcto)
csv = pd.read_csv('data.csv')
print("\nContenido del archivo CSV:")
print(csv)

# Leer archivo JSON (asegúrate de tener el archivo 'data.json' en el directorio correcto)
df = pd.read_json('data.json')
print("\nContenido del archivo JSON:")
print(df)

# Muestra las primeras 5 filas del DataFrame (head)
print("\nPrimeras 5 filas del DataFrame:")
print(personas.head())

# Muestra las últimas 5 filas del DataFrame (tail)
print("\nÚltimas 5 filas del DataFrame:")
print(personas.tail())

# Muestra información del DataFrame
print("\nInformación sobre el DataFrame:")
print(personas.info())
