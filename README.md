# Hand Blaster

Juego web de puntería controlado con la mano detectada por la webcam. Apunta con tu dedo índice y pellizca con índice + pulgar para disparar a los objetivos en movimiento.

## Cómo ejecutar en local
1. Abre `index.html` en un navegador moderno (Chrome/Edge/Firefox). Debes servirlo desde `http://localhost` o `https://` para que la cámara funcione.
2. Pulsa **Iniciar** para cargar el modelo y permitir el acceso a la cámara.
3. Mantén tu mano frente a la cámara, apunta con el índice y pellizca para disparar.

> Para pruebas rápidas, puedes levantar un servidor estático con Python: `python -m http.server 8000` y abrir `http://localhost:8000`.

## Despliegue en GitHub Pages
1. Crea el repositorio en GitHub y sube estos archivos a la rama `main`.
2. En **Settings → Pages**, elige **Source: Deploy from a branch** y selecciona la rama `main`, carpeta raíz (`/`).
3. Guarda la configuración y espera a que GitHub Pages publique el sitio; la URL será `https://<tu-usuario>.github.io/<repositorio>/`.
4. Si prefieres usar la rama `gh-pages`, habilita `Actions` y selecciona el flujo de trabajo de GitHub Pages para desplegar automáticamente.

## Tecnologías
- [MediaPipe Tasks Vision - HandLandmarker](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) para detectar la mano en el navegador.
- Canvas 2D para dibujar el escenario, la mirilla y los objetivos.
- JavaScript/HTML/CSS puro, sin build step.

## Controles rápidos
- **Iniciar**: carga modelo y activa la cámara.
- **Reiniciar**: reinicia la puntuación y los objetivos activos.
- Tecla **R**: atajo para reiniciar.

## Consejos
- Usa buena iluminación para que el modelo detecte bien la mano.
- Mantén la cámara estable y la mano visible en el encuadre.
- Si la cámara no se activa, comprueba permisos del navegador y que el sitio se sirva con `http://localhost` o `https://`.
