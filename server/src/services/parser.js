const { execFile } = require('child_process');
const path = require('path');
const { promisify } = require('util');

const execAsync = promisify(execFile);

async function parseWithPandoc(filePath) {
  try {
    const { stdout } = await execAsync('pandoc', [filePath, '-t', 'plain', '--wrap=none'], {
      timeout: 30000,
      maxBuffer: 10 * 1024 * 1024,
    });
    return stdout.trim();
  } catch (err) {
    console.warn('[Parser] pandoc 解析失败，降级到 LibreOffice:', err.message);
    return null;
  }
}

async function parseWithLibreOffice(filePath) {
  const outputDir = path.dirname(filePath);
  const outputFile = path.basename(filePath, path.extname(filePath)) + '.txt';

  await execAsync('soffice', [
    '--headless',
    '--convert-to', 'txt:Text',
    '--outdir', outputDir,
    filePath,
  ], { timeout: 60000 });

  const fs = require('fs');
  const txtPath = path.join(outputDir, outputFile);
  if (fs.existsSync(txtPath)) {
    return fs.readFileSync(txtPath, 'utf-8').trim();
  }
  return null;
}

async function parsePDF(filePath) {
  const results = [];

  try {
    const { stdout } = await execAsync('pdftotext', ['-layout', filePath, '-'], {
      timeout: 30000,
      maxBuffer: 10 * 1024 * 1024,
    });
    if (stdout.trim().length > 0) {
      results.push(stdout.trim());
    }
  } catch (err) {
    console.warn('[Parser] pdftotext 失败:', err.message);
  }

  if (results.length === 0) {
    return null;
  }

  return results.join('\n\n');
}

async function parseImage(filePath) {
  try {
    const { execFile: ef } = require('child_process');
    const tesseractExec = ef;

    const { stdout } = await promisify(tesseractExec)('tesseract', [
      filePath, 'stdout',
      '-l', 'chi_sim+eng',
      '--psm', '3',
    ], {
      timeout: 30000,
      maxBuffer: 10 * 1024 * 1024,
    });

    return stdout.trim();
  } catch (err) {
    console.warn('[Parser] tesseract 失败:', err.message);
    return null;
  }
}

function detectGarbledText(text) {
  if (!text || text.trim().length < 10) {
    return true;
  }

  const garbledPattern = /[\x00-\x08\x0B\x0C\x0E-\x1F]/g;
  const garbledCount = (text.match(garbledPattern) || []).length;
  if (garbledCount / text.length > 0.05) {
    return true;
  }

  const chineseChars = text.match(/[\u4e00-\u9fff]/g) || [];
  if (chineseChars.length / text.length < 0.02 && text.length > 100) {
    return true;
  }

  return false;
}

function hasQuestions(text) {
  if (!text) return false;
  return /(\d+)[.、)]/.test(text) &&
         (/(A|B|C|D)[.、)]/.test(text) || /答案[：:]/i.test(text) || /[对错√×✓✗]/.test(text));
}

const DOC_TEXT_TYPES = ['.docx', '.doc', '.rtf', '.odt', '.txt', '.md'];
const PDF_TYPES = ['.pdf'];
const IMAGE_TYPES = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'];
const OFFICE_TYPES = ['.ppt', '.pptx', '.xls', '.xlsx'];

async function parseDocument(filePath, fileType) {
  const ext = fileType.toLowerCase();

  if (IMAGE_TYPES.includes(ext)) {
    const ocrText = await parseImage(filePath);
    if (ocrText && !detectGarbledText(ocrText) && hasQuestions(ocrText)) {
      return ocrText;
    }
    return null;
  }

  if (PDF_TYPES.includes(ext)) {
    const pdfText = await parsePDF(filePath);
    if (pdfText && !detectGarbledText(pdfText)) {
      return pdfText;
    }
    return null;
  }

  if (DOC_TEXT_TYPES.includes(ext)) {
    const pandocText = await parseWithPandoc(filePath);
    if (pandocText && !detectGarbledText(pandocText)) {
      return pandocText;
    }

    const loText = await parseWithLibreOffice(filePath);
    if (loText && !detectGarbledText(loText)) {
      return loText;
    }

    return null;
  }

  if (OFFICE_TYPES.includes(ext)) {
    const loText = await parseWithLibreOffice(filePath);
    if (loText && !detectGarbledText(loText)) {
      return loText;
    }
    return null;
  }

  return null;
}

module.exports = { parseDocument, detectGarbledText, hasQuestions };