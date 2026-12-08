import pandas as pd

datos = pd.read_csv("datosconerrores.csv")

#print(datos.to_string())

#Borra todas las lineas con algun dato vacio
#Tambien puede hacerse asi:
#datos.dropna(inplace=True)
#nuevosdatos = datos.dropna()
#print(nuevosdatos)

#Llenara los espacios vacios con 100, incluido fechas, por tanto no es lo mas convenientes
#datos.fillna(100, inplace=True)
#Para hacerlo solo en las calorias lo hariamos asi
#datos["Calories"].fillna(100, inplace=True)
#Pero seria mas correcto con variables, en este caso, sustituyendo las calorias vacias por las medias

calorias = datos["Calories"].mean() #media
#calorias = datos["Calories"].median() #mediana
#calorias = datos["Calories"].mode()[0] #moda
datos["Calories"].fillna(calorias, inplace=True)
print(datos)