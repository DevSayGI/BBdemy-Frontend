// src/app/components/cursos/cursos.component.ts
import { Component, OnInit } from '@angular/core';
import { CursoService, Curso } from '../../service/curso.service';

@Component({
  selector: 'app-cursos',
  templateUrl: './cursos.components.html',
  styleUrls: ['./cursos.components.css']
})
export class CursosComponent implements OnInit {
  cursos: Curso[] = [];
  carregando = false;
  erro: string | null = null;

  constructor(private cursoService: CursoService) {}

  ngOnInit(): void {
    this.obterCursos();
  }

  obterCursos(): void {
    this.carregando = true;
    this.erro = null;
    this.cursoService.listar().subscribe({
      next: (dados) => {
        this.cursos = dados;
        this.carregando = false;
      },
      error: (err) => {
        console.error('Erro ao buscar cursos', err);
        this.erro = 'Não foi possível carregar os cursos';
        this.carregando = false;
      }
    });
  }

  remover(id?: string): void {
    if (!id) return;
    this.cursoService.deletar(id).subscribe({
      next: () => this.obterCursos(),
      error: (err) => console.error('Erro ao deletar', err)
    });
  }
}
