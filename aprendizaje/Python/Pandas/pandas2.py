import pandas as pd

# Crear un diccionario con datos de calorías y ejercicio
datos = {
    "calorias": [450, 120, 500, 780],
    "ejercicio": [60, 90, 60, 120]
}

# Crear un DataFrame a partir del diccionario
serie = pd.DataFrame(datos)

# Imprimir el DataFrame completo
print("DataFrame completo:")
print(serie)

# Imprimir solo la columna "calorias"
print("\nColumna 'calorias':")
print(serie["calorias"])

# Usando loc para imprimir una fila en concreto (en este caso la fila con índice 1)
print("\nFila con índice 1:")
print(serie.loc[1])
