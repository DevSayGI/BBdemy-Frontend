// =====================================================================
// FE-9 · Gerenciamento de aulas e materiais
// =====================================================================
// - Adiciona, edita, reordena e remove aulas, vídeos e materiais.
// - Material pode ser do curso todo ou de uma aula específica.
// - A prévia mostra como o curso vai ficar antes de ser enviado.

import { Component, computed, input, model, signal } from '@angular/core';

import { ROTULO_MATERIAL } from '../../detalhe/curso-detalhe.component';
import { Aula, Material, TipoAula, TipoMaterial } from '../../curso.models';
import { aulaPossuiVideo, urlValida } from '../curso-form.regras';
import { moverItem, removerAulaDaEstrutura, resumirEstrutura } from './estrutura-curso.regras';

@Component({
  selector: 'app-estrutura-curso',
  templateUrl: './estrutura-curso.component.html',
  styleUrl: './estrutura-curso.component.css',
})
export class EstruturaCursoComponent {
  readonly aulas = model.required<Aula[]>();
  readonly materiais = model.required<Material[]>();
  readonly editavel = input(true);

  protected readonly rotuloMaterial = ROTULO_MATERIAL;
  protected readonly tiposMaterial = Object.keys(ROTULO_MATERIAL) as TipoMaterial[];
  protected readonly resumo = computed(() => resumirEstrutura(this.aulas(), this.materiais()));
  protected readonly materiaisGerais = computed(() =>
    this.materiais().filter((m) => m.aulaId === null),
  );

  protected readonly erroMaterial = signal(false);
  private proximoId = 1;

  protected linkValido(url: string | null): boolean {
    return !!url && urlValida(url);
  }

  protected materiaisDaAula(aulaId: string): Material[] {
    return this.materiais().filter((m) => m.aulaId === aulaId);
  }

  protected aulaTemVideo(aula: Aula): boolean {
    return aulaPossuiVideo(aula, this.materiais());
  }

  // ---------- Aulas ----------

  protected adicionarAula(campo: HTMLInputElement): void {
    const titulo = campo.value.trim();
    if (!titulo) return;
    this.aulas.update((aulas) => [
      ...aulas,
      { id: this.novoId('aula'), titulo, tipo: 'VIDEO', videoUrl: null, duracaoMin: null },
    ]);
    campo.value = '';
    campo.focus();
  }

  protected alterarAula(id: string, alteracao: Partial<Aula>): void {
    this.aulas.update((aulas) => aulas.map((a) => (a.id === id ? { ...a, ...alteracao } : a)));
  }

  protected alterarTipo(id: string, tipo: string): void {
    const tipoAula = tipo as TipoAula;
    const aula = this.aulas().find((item) => item.id === id);
    const possuiVideoNoConteudo = aula?.conteudos?.some((conteudo) => conteudo.tipo === 'VIDEO') ?? false;
    this.alterarAula(
      id,
      tipoAula === 'TEXTO' && !possuiVideoNoConteudo
        ? { tipo: tipoAula, videoUrl: null }
        : { tipo: tipoAula },
    );
  }

  protected alterarDuracao(id: string, valor: string): void {
    const minutos = Number(valor);
    this.alterarAula(id, { duracaoMin: minutos > 0 ? minutos : null });
  }

  protected moverAula(indice: number, delta: number): void {
    this.aulas.update((aulas) => moverItem(aulas, indice, delta));
  }

  protected removerAula(id: string): void {
    const estrutura = removerAulaDaEstrutura(this.aulas(), this.materiais(), id);
    this.aulas.set(estrutura.aulas);
    this.materiais.set(estrutura.materiais);
  }

  // ---------- Materiais ----------

  protected adicionarMaterial(nome: HTMLInputElement, url: HTMLInputElement): void {
    const valido = !!nome.value.trim() && urlValida(url.value);
    this.erroMaterial.set(!valido);
    if (!valido) return;
    this.materiais.update((materiais) => [
      ...materiais,
      {
        id: this.novoId('material'),
        nome: nome.value.trim(),
        tipo: 'LINK',
        url: url.value.trim(),
        aulaId: null,
      },
    ]);
    nome.value = '';
    url.value = '';
    nome.focus();
  }

  protected alterarMaterial(id: string, alteracao: Partial<Material>): void {
    this.materiais.update((materiais) =>
      materiais.map((m) => (m.id === id ? { ...m, ...alteracao } : m)),
    );
  }

  protected alterarTipoMaterial(id: string, tipo: string): void {
    this.alterarMaterial(id, { tipo: tipo as TipoMaterial });
  }

  protected moverMaterial(indice: number, delta: number): void {
    this.materiais.update((materiais) => moverItem(materiais, indice, delta));
  }

  protected removerMaterial(id: string): void {
    this.materiais.update((materiais) => materiais.filter((m) => m.id !== id));
  }

  private novoId(prefixo: string): string {
    return `${prefixo}-${Date.now()}-${this.proximoId++}`;
  }
}
