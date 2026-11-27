// Guarda os elementos da página para usar nos comandos abaixo.
var cameraInput = document.getElementById('camera-input');
var galleryInput = document.getElementById('gallery-input');
var cameraButton = document.getElementById('camera-button');
var galleryButton = document.getElementById('gallery-button');
var photo = document.getElementById('photo');
var readButton = document.getElementById('read-button');
var message = document.getElementById('message');
var plateText = document.getElementById('plate');

// Os dois botões abrem seletores diferentes: câmera ou galeria.
cameraButton.addEventListener('click', function () {
  cameraInput.click();
});

galleryButton.addEventListener('click', function () {
  galleryInput.click();
});

// Mostra na tela a foto selecionada em qualquer um dos botões.
function loadPhoto(input) {
  var file = input.files[0];
  input.value = '';

  if (file) {
    readButton.disabled = true;
    photo.src = URL.createObjectURL(file);
    photo.hidden = false;
    plateText.textContent = '---';
    message.textContent = 'Carregando a foto...';
  }
}

cameraInput.addEventListener('change', function () {
  loadPhoto(cameraInput);
});

galleryInput.addEventListener('change', function () {
  loadPhoto(galleryInput);
});

photo.addEventListener('load', function () {
  readButton.disabled = false;
  message.textContent = 'Foto pronta. Toque em “Ler placa”.';
});

// Procura um retângulo que possa ser uma placa usando o OpenCV.
function findPlate() {
  var original = cv.imread(photo);
  var gray = new cv.Mat();
  var edges = new cv.Mat();
  var contours = new cv.MatVector();
  var hierarchy = new cv.Mat();
  var best = null;
  var bestArea = 0;

  cv.cvtColor(original, gray, cv.COLOR_RGBA2GRAY);
  cv.Canny(gray, edges, 70, 180);
  cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);

  for (var i = 0; i < contours.size(); i++) {
    var contour = contours.get(i);
    var box = cv.boundingRect(contour);
    var ratio = box.width / box.height;
    var area = box.width * box.height;

    // Placas costumam ser mais largas do que altas.
    if (ratio > 2 && ratio < 6 && area > bestArea && area < original.cols * original.rows * 0.2) {
      best = box;
      bestArea = area;
    }

    contour.delete();
  }

  var result = document.createElement('canvas');

  if (best) {
    var padding = 8;
    var x = Math.max(0, best.x - padding);
    var y = Math.max(0, best.y - padding);
    var width = Math.min(original.cols - x, best.width + padding * 2);
    var height = Math.min(original.rows - y, best.height + padding * 2);
    var crop = original.roi(new cv.Rect(x, y, width, height));
    cv.imshow(result, crop);
    crop.delete();
  } else {
    // Se não achar um retângulo, tenta ler a imagem toda.
    cv.imshow(result, original);
  }

  original.delete();
  gray.delete();
  edges.delete();
  contours.delete();
  hierarchy.delete();

  return result;
}

// Melhora o contraste antes de enviar a imagem para o OCR.
function improveImage(canvas) {
  var result = document.createElement('canvas');
  var context = result.getContext('2d');
  var scale = Math.max(1, 600 / canvas.width);

  result.width = canvas.width * scale;
  result.height = canvas.height * scale;
  context.filter = 'grayscale(1) contrast(1.5)';
  context.drawImage(canvas, 0, 0, result.width, result.height);

  return result;
}

// Lê os caracteres da imagem com o Tesseract.
readButton.addEventListener('click', function () {
  if (!window.cv || !cv.Mat) {
    message.textContent = 'O OpenCV ainda está carregando. Tente novamente em alguns segundos.';
    return;
  }

  if (!window.Tesseract) {
    message.textContent = 'Não foi possível carregar o OCR. Confira a conexão com a internet.';
    return;
  }

  readButton.disabled = true;
  message.textContent = 'Lendo a placa...';

  try {
    var plateImage = findPlate();
    var clearImage = improveImage(plateImage);

    Tesseract.recognize(clearImage.toDataURL(), 'eng', {
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    }).then(function (result) {
      var text = result.data.text.toUpperCase().replace(/[^A-Z0-9]/g, '');
      var match = text.match(/[A-Z]{3}[0-9][A-Z][0-9]{2}/) || text.match(/[A-Z]{3}[0-9]{4}/);

      if (match) {
        plateText.textContent = match[0];
        message.textContent = 'Leitura concluída. Confira se os caracteres estão corretos.';
      } else {
        plateText.textContent = 'Não encontrada';
        message.textContent = 'Tente outra foto, mais próxima e bem iluminada.';
      }

      readButton.disabled = false;
    }).catch(function () {
      message.textContent = 'Ocorreu um erro ao ler a foto. Tente novamente.';
      readButton.disabled = false;
    });
  } catch (error) {
    message.textContent = 'Não foi possível processar a foto. Tente outra imagem.';
    readButton.disabled = false;
  }
});
