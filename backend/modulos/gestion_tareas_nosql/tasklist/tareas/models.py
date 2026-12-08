from mongoengine import Document, StringField, BooleanField

# Define la clase Tarea como un Documento de MongoDB.
class Tarea(Document):
    # Campo de texto con un máximo de 100 caracteres para el nombre de la tarea.
    nombre = StringField(max_length=100)

    # Campo booleano que indica si la tarea está completada o no. Por defecto es False.
    completada = BooleanField(default=False)

    # Método que define la representación en texto del objeto.
    def __str__(self):
        return self.nombre
