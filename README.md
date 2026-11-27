# Anchieta RA - Atividade 03

Aplicacao web de realidade aumentada markerless baseada em camera, GPS e bussola do celular. Ela mostra um marcador 3D e o nome de cada local em coordenadas geograficas, sem usar imagem-alvo ou QR code.

## Como usar e calibrar

1. Publique esta pasta em um host HTTPS (GitHub Pages, Netlify ou Vercel).
2. Abra o link no celular, toque em **INICIAR RA** e autorize camera, localizacao e bussola.
3. Toque no icone de engrenagem. Em cada local, fique proximo da entrada, toque em **Gravar aqui** e repita para: Predio 1, Predio 2, Predio 3, Predio 4 e Anfiteatro.
4. O app impede salvar pontos com distancia inferior a 50 m. Exporte o JSON ao final como backup das coordenadas.
5. Filme a demonstracao com gravador de tela enquanto caminha e aponta a camera para os cinco locais.

## Estrutura

- `index.html`: tela do aplicativo.
- `app.js`: camera, GPS, bussola, calculo de distancia/rumo e cena Three.js.
- `style.css`: interface responsiva.
- `assets/map_pin.fbx`: marcador 3D fornecido.

## Observacoes

- GPS e camera funcionam apenas em HTTPS ou localhost; nao abra o HTML diretamente pelo gerenciador de arquivos.
- A precisao de GPS varia. Para melhor resultado, calibre do lado de fora, com o celular parado por alguns segundos e localizacao de alta precisao ativada.
- O app usa Three.js e FBXLoader por CDN, portanto o celular precisa de internet durante a demonstracao.
