from numpy import random

nombres = ["Alberto", "Alfonso", "Lucia", "Sandra", "Sergio", "Santiago"]

# Elige al azar un ganador entre las personas
ganador = random.choice(nombres)
print("El ganador del sorteo es: " + ganador)

# Elige 3 ganadores al azar
ganador = random.choice(nombres, size=(3))
print("\n3 Ganadores al azar:")
print(ganador)

# También se puede mostrar en 2 dimensiones (por ejemplo, 3 filas y 5 columnas)
ganador = random.choice(nombres, size=(3, 5))
print("\nGanadores en una matriz 3x5:")
print(ganador)
