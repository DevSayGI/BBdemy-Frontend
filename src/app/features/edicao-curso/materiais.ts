// Regras dos arquivos de apoio do curso (funções puras, fáceis de testar).

// TODO(BE): falta o back-end: ainda não existe upload de materiais. Estes limites são nossos.
export const EXTENSOES = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'txt', 'zip', 'py', 'csv', 'png', 'jpg', 'mp4'];
export const TAMANHO_MAXIMO = 20 * 1024 * 1024; // 20 MB por arquivo
export const MAXIMO_ARQUIVOS = 10;

export const ACCEPT = EXTENSOES.map((e) => `.${e}`).join(',');

export interface Material {
  nome: string;
  /** Só existe nos arquivos escolhidos agora; os que já estavam no curso só têm o nome. */
  tamanho?: number;
}

/** Ex.: 1536 -> "1,5 KB". */
export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const unidades = ['KB', 'MB', 'GB'];
  let valor = bytes / 1024;
  let i = 0;
  while (valor >= 1024 && i < unidades.length - 1) {
    valor /= 1024;
    i++;
  }
  return `${valor.toFixed(1).replace('.', ',')} ${unidades[i]}`;
}

/** Separa os arquivos escolhidos em aceitos e recusados (com o motivo da recusa). */
export function validarArquivos(escolhidos: File[], atuais: Material[]): { aceitos: Material[]; erros: string[] } {
  const aceitos: Material[] = [];
  const erros: string[] = [];
  const nomes = new Set(atuais.map((m) => m.nome.toLowerCase()));

  for (const arquivo of escolhidos) {
    const extensao = arquivo.name.split('.').pop()?.toLowerCase() ?? '';
    if (!EXTENSOES.includes(extensao)) {
      erros.push(`"${arquivo.name}": tipo de arquivo não aceito.`);
    } else if (arquivo.size > TAMANHO_MAXIMO) {
      erros.push(`"${arquivo.name}": passa do limite de 20 MB.`);
    } else if (nomes.has(arquivo.name.toLowerCase())) {
      erros.push(`"${arquivo.name}": já foi adicionado.`);
    } else if (atuais.length + aceitos.length >= MAXIMO_ARQUIVOS) {
      erros.push(`"${arquivo.name}": o limite é de ${MAXIMO_ARQUIVOS} arquivos por curso.`);
    } else {
      nomes.add(arquivo.name.toLowerCase());
      aceitos.push({ nome: arquivo.name, tamanho: arquivo.size });
    }
  }
  return { aceitos, erros };
}
