import pandas as pd

# Diccionario con datos de usuarios
mi_diccionario = {
    "usuarios": ["Andres", "Sergio", "Isabel"],
    "edad": [24, 15, 65],
    "id": [1, 2, 3]
}

# Convertir el diccionario a un DataFrame
dt = pd.DataFrame(mi_diccionario)

# Mostrar el DataFrame
print("DataFrame:")
print(dt)

# Crear una Serie con índices personalizados
serie = pd.Series([1, 2, 3], index=["x", "y", "z"])
print("\nSerie:")
print(serie)

# Acceder a un valor específico de la Serie usando su índice
print("\nValor en el índice 'y':")
print(serie["y"])
