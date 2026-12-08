# Importa la clase AppConfig de Django, que es la clase base para configurar aplicaciones Django.
from django.apps import AppConfig

class TareasConfig(AppConfig):
    """
    Configuración de la aplicación de tareas. 
    Esta clase es la encargada de establecer los valores predeterminados de la aplicación 
    y su nombre dentro del proyecto Django.
    """
    default_auto_field = 'django.db.models.BigAutoField'  # Define el tipo de campo automático (ID)
    name = 'tareas'  # Define el nombre de la aplicación (el nombre de la carpeta dentro del proyecto)
