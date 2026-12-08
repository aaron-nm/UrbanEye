from django.apps import AppConfig

# Define la configuración de la aplicación "tareas".
class TareasConfig(AppConfig):
    # Especifica el tipo de campo auto generado por defecto para las claves primarias.
    # 'BigAutoField' crea un campo auto incremental de tipo BIGINT.
    default_auto_field = 'django.db.models.BigAutoField'

    # Nombre interno de la aplicación, debe coincidir con la carpeta del módulo.
    name = 'tareas'
