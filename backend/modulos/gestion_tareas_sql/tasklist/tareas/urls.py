from django.urls import path
from . import views  # Importa las vistas definidas en 'views.py'

# Define las rutas URL para las tareas.
urlpatterns = [
    # Ruta principal, que redirige a la vista que lista las tareas.
    path('', views.lista_tareas, name='lista_tareas'),
    
    # Ruta para agregar una nueva tarea. Acciona la vista 'agregar_tarea'.
    path('agregar/', views.agregar_tarea, name='agregar_tarea'),
    
    # Ruta para eliminar una tarea. Recibe el ID de la tarea como un parámetro.
    # 'tarea_id' se pasa a la vista 'eliminar_tarea' para que se elimine la tarea correspondiente.
    path('eliminar/<int:tarea_id>/', views.eliminar_tarea, name='eliminar_tarea'),
    
    # Ruta para marcar una tarea como completada. Similar a la anterior, recibe el ID de la tarea.
    path('completar/<int:tarea_id>/', views.marcar_completada, name='marcar_completada'),
]
