# Importa la función path para definir rutas y el archivo views donde están las funciones que responderán a esas rutas.
from django.urls import path
from . import views

# Lista de rutas URL que apuntan a funciones en views.py
urlpatterns = [
    # Ruta raíz ("/") redirige a la vista que muestra la lista de tareas
    path('', views.lista_tareas, name='lista_tareas'),

    # Ruta para agregar una nueva tarea
    path('agregar/', views.agregar_tarea, name='agregar_tarea'),

    # Ruta alternativa para ver la lista de tareas
    path('listar/', views.lista_tareas, name='lista_tareas'),

    # Ruta para eliminar una tarea específica usando su ID como string
    path('eliminar/<str:tarea_id>/', views.eliminar_tarea, name='eliminar_tarea'),

    # Ruta para marcar una tarea como completada usando su ID como string
    path('completar/<str:tarea_id>/', views.marcar_completada, name='marcar_completada'),
]
# 