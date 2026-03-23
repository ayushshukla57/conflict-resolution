from django.urls import path
from . import views

urlpatterns = [
    path('sanitize/', views.sanitize_message, name='sanitize_message'),
    path('', views.ping, name='ping'),
]
