# Pastor-Mathews-Examen-Parcial-2
# Bajar la imagen en docker

docker pull mthwssd/examen-gestion-vuelos:v1
docker run -d --name examen-hub -p 8081:80 mthwssd/examen-gestion-vuelos:v1