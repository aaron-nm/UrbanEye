from django.db import models

# Modelo para representar una tarea en la base de datos.
class Tarea(models.Model):
    """
    El modelo Tarea representa una tarea en el sistema.
    Cada tarea tiene una descripción y un campo que indica si está completada o no.
    """
    descripcion = models.CharField(max_length=200)  # Un campo de texto para almacenar la descripción de la tarea.
    completada = models.BooleanField(default=False)  # Un campo booleano para indicar si la tarea está completada.

    def __str__(self):
        """
        Devuelve una representación legible de la tarea, en este caso, la descripción.
        Esto es útil cuando se muestran instancias de Tarea en la administración de Django o en la consola.
        """
        return self.descripcion
