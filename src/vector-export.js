import QRCode from 'qrcode';

const rect = (x, y, width, height, radius = 0, fill = 'currentColor') =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}"/>`;

function moduleShape(x, y, unit, shape, color) {
  if (shape === 'dotted') {
    return `<circle cx="${x + unit / 2}" cy="${y + unit / 2}" r="${unit * .42}" fill="${color}"/>`;
  }
  if (shape === 'mosaic') {
    const inset = unit * .13;
    return rect(x + inset, y + inset, unit - 2 * inset, unit - 2 * inset, 0, color);
  }
  if (['rounded', 'soft', 'capsule'].includes(shape)) {
    const inset = shape === 'soft' ? unit * .05 : shape === 'capsule' ? unit * .12 : unit * .08;
    const radius = shape === 'soft' ? unit * .38 : shape === 'capsule' ? unit * .5 : unit * .26;
    return rect(x + inset, y + inset, unit - 2 * inset, unit - 2 * inset, radius, color);
  }
  return rect(x, y, unit, unit, 0, color);
}

function finder(x, y, unit, shape, foreground, background) {
  const corner = shape === 'square' ? 0 : unit * 1.1;
  const centerCorner = shape === 'dotted' ? unit * 1.5 : corner * .72;
  return [
    rect(x, y, 7 * unit, 7 * unit, corner, foreground),
    rect(x + unit, y + unit, 5 * unit, 5 * unit, corner * .72, background),
    shape === 'dotted'
      ? `<circle cx="${x + 3.5 * unit}" cy="${y + 3.5 * unit}" r="${centerCorner}" fill="${foreground}"/>`
      : rect(x + 2 * unit, y + 2 * unit, 3 * unit, 3 * unit, centerCorner, foreground),
  ].join('');
}

function isFinder(row, column, size) {
  return (row < 7 && column < 7) || (row < 7 && column >= size - 7) || (row >= size - 7 && column < 7);
}

export function buildVectorSvg({ url, canvas, size, margin, shape, foreground, background }) {
  const matrix = QRCode.create(url, { errorCorrectionLevel: 'H' }).modules;
  const unit = canvas.width / (matrix.size + 4);
  const extra = (margin - 2) * unit;
  const total = canvas.width + 2 * extra;
  const pieces = [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size}" height="${size}" viewBox="${-extra} ${-extra} ${total} ${total}">`,
    rect(-extra, -extra, total, total, 0, background),
  ];

  for (let row = 0; row < matrix.size; row += 1) {
    for (let column = 0; column < matrix.size; column += 1) {
      if (!matrix.data[row * matrix.size + column] || isFinder(row, column, matrix.size)) continue;
      pieces.push(moduleShape((column + 2) * unit, (row + 2) * unit, unit, shape, foreground));
    }
  }
  const edge = (matrix.size - 7 + 2) * unit;
  pieces.push(finder(2 * unit, 2 * unit, unit, shape, foreground, background));
  pieces.push(finder(edge, 2 * unit, unit, shape, foreground, background));
  pieces.push(finder(2 * unit, edge, unit, shape, foreground, background));

  const frame = document.querySelector('#qr-frame');
  if (frame.classList.contains('has-guide')) {
    const badgeSize = canvas.width * parseFloat(frame.style.getPropertyValue('--guide-size')) / 100;
    if (badgeSize > 0) {
      const badge = document.createElement('canvas');
      badge.width = badge.height = Math.ceil(badgeSize);
      const origin = (canvas.width - badgeSize) / 2;
      badge.getContext('2d').drawImage(canvas, origin, origin, badgeSize, badgeSize, 0, 0, badge.width, badge.height);
      pieces.push(`<image x="${origin}" y="${origin}" width="${badgeSize}" height="${badgeSize}" href="${badge.toDataURL('image/png')}"/>`);
    }
  }

  pieces.push('</svg>');
  return pieces.join('');
}
